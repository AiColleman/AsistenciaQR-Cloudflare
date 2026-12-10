import type { Pool, PoolClient } from 'pg';
import { AuthService } from '../auth/auth_service.js';
import { configuredSecret, sessionToken } from '../auth/auth_http.js';
import { ClassroomService } from '../classroom/classroom_service.js';
import { AuthenticationError, DependencyUnavailableError, ForbiddenError, NotFoundError } from '../contracts/errors.js';
import { CorrectionService } from '../corrections/correction_service.js';
import { getAppPool } from '../db/pool.js';
import { getCloudflareEnv } from '../db/cloudflare_env.js';
import { buildAttendanceAiPrompt } from './attendance_ai_prompt.js';
import { runFamilyIdempotent, withFamilyTransaction } from '../families/family_transactions.js';
import { computeCanonicalRequestHash } from '../operations/operation_service.js';
import { buildExportDataSource } from '../reports/report_queue_consumer.js';
import { ReportService } from '../reports/report_service.js';
import { getReportsBucket, getReportsQueue } from '../reports/report_storage.js';
import type { ReportPrintLayout } from '../reports/export_summary.js';
import { SystemClock } from '../utils/clock.js';
import { DashboardService } from './dashboard_service.js';
import { assertEnabled, assertExportPeriod, createSupervisionHandlers, type ReportInput, type SupervisionAccess } from './supervision_http.js';

const clock = new SystemClock();

function initialize() {
  const pool = getAppPool();
  const auth = new AuthService(pool, clock, configuredSecret());
  return {
    pool, auth,
    dashboard: new DashboardService(pool, clock, new ClassroomService(pool, clock, auth)),
    corrections: new CorrectionService(pool, clock, auth),
    reports: new ReportService(pool, clock),
  };
}

let runtime: ReturnType<typeof initialize> | undefined;
function services() {
  return runtime ??= initialize();
}

async function adminAccess(
  database: Pick<Pool | PoolClient, 'query'>, schoolId: string, actorId: string, lock = false,
) {
  const { rows } = await database.query(
    `SELECT s.timezone, s.gate_enabled, s.class_enabled, a.session_epoch,
            (timezone(s.timezone, $3::timestamptz))::date::text AS school_day
     FROM app.schools s JOIN app.account_roles r ON r.school_id = s.id AND r.role = 'ADMIN'
     JOIN app.accounts a ON a.id = r.account_id AND a.active
     JOIN app.account_mfa m ON m.account_id = a.id
     WHERE s.id = $1 AND a.id = $2 AND s.status = 'ACTIVE'
       AND r.valid_from <= (timezone(s.timezone, $3::timestamptz))::date
       AND (r.valid_to IS NULL OR r.valid_to >= (timezone(s.timezone, $3::timestamptz))::date)
     ${lock ? 'FOR SHARE OF s, r, a, m' : ''}`,
    [schoolId, actorId, clock.nowUtc()],
  );
  const row = rows[0];
  if (!row) throw new ForbiddenError('Se requiere acceso vigente de Administración y MFA.');
  return {
    timezone: String(row.timezone), schoolDay: String(row.school_day), epoch: Number(row.session_epoch),
    gateEnabled: row.gate_enabled === true, classEnabled: row.class_enabled === true,
  };
}

async function lockAccess(client: PoolClient, scope: SupervisionAccess, lock = true) {
  const claims = services().auth.parseSessionToken(scope.token);
  if (!claims || claims.accountId !== scope.actorId || !Number.isFinite(claims.expiresAt) ||
      claims.expiresAt <= clock.now().getTime()) throw new AuthenticationError();
  if (!claims.mfaVerified) throw new ForbiddenError();
  const permission = await adminAccess(client, scope.schoolId, scope.actorId, lock);
  if (permission.epoch !== claims.epoch) throw new AuthenticationError();
  return permission;
}

function mutate<T>(
  scope: SupervisionAccess, operationName: string, key: string, input: unknown, channel: 'GATE' | 'CLASS' | 'BOTH',
  work: (client: PoolClient, schoolDay: string) => Promise<T>,
) {
  async function check(client: PoolClient) {
    const current = await lockAccess(client, scope);
    assertEnabled(current, channel);
    return current;
  }
  return runFamilyIdempotent(services().pool, {
    actorId: scope.actorId, schoolId: scope.schoolId, operationName, idempotencyKey: key,
    httpStatus: operationName === 'createExport' ? 201 : 200,
    requestHash: computeCanonicalRequestHash({ schoolId: scope.schoolId, input }),
    revalidateAccess: async (client) => { await check(client); },
  }, async (client) => {
    const current = await check(client);
    return work(client, current.schoolDay);
  });
}

async function reportSource(client: PoolClient, scope: SupervisionAccess, input: ReportInput) {
  return buildExportDataSource(client, services().dashboard, scope, input);
}

export const supervisionHttp = createSupervisionHandlers({
  async authorize(request, schoolId) {
    const token = sessionToken(request);
    const { auth, pool } = services();
    const session = await auth.getMe(token);
    if (!session.mfaVerified) throw new ForbiddenError('Completa la verificación adicional de seguridad.');
    const { epoch: _epoch, ...permission } = await adminAccess(pool, schoolId, session.accountId);
    return { actorId: session.accountId, schoolId, token, ...permission };
  },
  board: (scope, input) => services().dashboard.board(scope, input),
  gateOverview: (scope, day) => services().dashboard.gateOverview(scope, day),
  reportCalendar: (scope, input) => services().dashboard.reportCalendar(scope, input),
  reportDay: (scope, input) => services().dashboard.reportDay(scope, input),
  gateSeries: (scope, input) => services().dashboard.gateSeries(scope, input),
  studentRanking: (scope, input) => withFamilyTransaction(services().pool, async (client) => {
    const current = await lockAccess(client, scope);
    assertEnabled(current, 'GATE');
    if (input.to > current.schoolDay) throw new ForbiddenError();
    const { rows } = await client.query<{ name:string; count:number; year:string; studentId:string; yearId:string }>(
      `SELECT concat_ws(' ',s.given_names,s.family_names) AS name, ay.name AS year, s.id AS "studentId", ay.id AS "yearId", count(*)::int AS count
       FROM app.gate_expected x
       JOIN app.gate_days d ON d.id=x.gate_day_id AND d.school_id=x.school_id
       JOIN app.students s ON s.id=x.student_id AND s.school_id=x.school_id
       JOIN app.sections sec ON sec.id=x.section_id AND sec.school_id=x.school_id
       JOIN app.academic_years ay ON ay.id=sec.academic_year_id AND ay.school_id=x.school_id
       LEFT JOIN app.gate_entries e ON e.gate_day_id=d.id AND e.school_id=d.school_id AND e.student_id=x.student_id AND e.status='ACTIVE'
       WHERE x.school_id=$1 AND d.school_day BETWEEN $2::date AND $3::date AND x.exempt=FALSE
         AND (($4='late' AND e.id IS NOT NULL AND e.punctuality='LATE') OR
              ($4='missing' AND d.state='CLOSED' AND d.quality_status <> 'REQUIRES_REVIEW' AND e.id IS NULL))
       GROUP BY s.id,s.given_names,s.family_names,ay.id,ay.name ORDER BY count DESC,name ASC,ay.name ASC LIMIT 10`,
      [scope.schoolId,input.from,input.to,input.kind]
    );
    return rows;
  }),
  studentDetail: (scope, input) => withFamilyTransaction(services().pool, async (client) => {
    const current = await lockAccess(client, scope);
    assertEnabled(current, 'GATE');
    if (input.to > current.schoolDay) throw new ForbiddenError();
    const {rows}=await client.query<{day:string;section:string}>(
      `SELECT d.school_day::text AS day, sec.name AS section
       FROM app.gate_expected x
       JOIN app.gate_days d ON d.id=x.gate_day_id AND d.school_id=x.school_id
       JOIN app.sections sec ON sec.id=x.section_id AND sec.school_id=x.school_id
       LEFT JOIN app.gate_entries e ON e.gate_day_id=d.id AND e.school_id=d.school_id AND e.student_id=x.student_id AND e.status='ACTIVE'
       WHERE x.school_id=$1 AND d.school_day BETWEEN $2::date AND $3::date
         AND x.student_id=$4 AND sec.academic_year_id=$5 AND x.exempt=FALSE
         AND (($6='late' AND e.id IS NOT NULL AND e.punctuality='LATE') OR
              ($6='missing' AND d.state='CLOSED' AND d.quality_status <> 'REQUIRES_REVIEW' AND e.id IS NULL))
       ORDER BY d.school_day DESC, sec.name LIMIT 1000`,
      [scope.schoolId,input.from,input.to,input.studentId,input.yearId,input.kind]);
    return rows;
  }),
  analyzeAttendance: async (aggregate, intent) => {
    const environment = getCloudflareEnv();
    if (environment?.AI_ANALYSIS_ENABLED !== 'true') throw new DependencyUnavailableError('El análisis con IA está pendiente de activación. Los gráficos siguen disponibles.');
    const ai = environment.AI;
    if (!ai) throw new DependencyUnavailableError('El análisis con IA no está disponible en este momento.');
    try {
      const output = await ai.run('@cf/meta/llama-3.1-8b-instruct-fp8-fast', {
        messages: [
          { role: 'system', content: 'Responde brevemente en español usando solo los datos proporcionados. Los totales son registros por alumno y jornada, no alumnos únicos. No infieras faltas a partir de esperados menos ingresos: puede haber jornadas abiertas o exenciones. No infieras causas ni puntualidad de aula. Si faltan datos, dilo.' },
          { role: 'user', content: buildAttendanceAiPrompt(aggregate, intent) },
        ], max_tokens: 250,
      });
      const answer = typeof output === 'object' && output !== null && 'response' in output ? output.response : null;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('empty response');
      return answer.trim().slice(0, 4000);
    } catch {
      throw new DependencyUnavailableError('No se pudo generar el análisis. Es posible que la cuota de IA esté agotada; intenta más tarde.');
    }
  },
  pending: (scope, day, sectionId) => services().dashboard.pending(scope, day, sectionId),
  incident: (scope, day, sectionId) => services().dashboard.incident(scope, day, sectionId),
  exportOptions: (scope, input) => services().dashboard.exportOptions(scope, input),
  previewReport: (scope, input) => withFamilyTransaction(services().pool, async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const current = await lockAccess(client, scope, false);
    assertExportPeriod(current, input);
    const { query, catalog, source } = await reportSource(client, { ...scope, ...current }, input);
    return services().reports.previewExport(scope.schoolId, scope.actorId, query, source, catalog, input.shiftId, input.gradeId);
  }),
  decide: (scope, id, input, key) => mutate(scope, 'decideCorrection', key, { id, input }, 'CLASS', async (client, schoolDay) => {
    const target = await client.query('SELECT id FROM app.corrections WHERE school_id = $1 AND id = $2 AND context = \'CLASS\'', [scope.schoolId, id]);
    if (!target.rowCount) throw new NotFoundError('Solicitud de Aula no encontrada.');
    const decision = await services().corrections.decideCorrection(
      scope.actorId, scope.schoolId, id, input, { transaction: client, schoolDay },
    );
    return { id: decision.id, status: decision.status, version: decision.version };
  }),
  exportReport: async (scope, input, key) => {
    const queue = getReportsQueue();
    const bucket = getReportsBucket();
    if (queue && bucket) {
      let enqueuedFresh = false;
      const result = await mutate(scope, 'createExport', key, input, input.context === 'CLASSROOM' ? 'CLASS' : input.context, async (client, schoolDay) => {
        enqueuedFresh = true;
        const { query, source } = await reportSource(client, { ...scope, schoolDay }, input);
        const receipt = await services().reports.enqueueExport(scope.schoolId, scope.actorId, query, source, input, schoolDay);
        return { exportId: receipt.exportId, resourceId: receipt.exportId, fileName: receipt.fileName, format: receipt.format, status: receipt.status };
      });
      if (enqueuedFresh) {
        try {
          await queue.send({ exportId: result.exportId, schoolId: scope.schoolId, actorId: scope.actorId });
        } catch {
          await services().pool.query(
            `UPDATE app.exports SET status = 'FAILED', updated_at = NOW()
             WHERE id = $1 AND school_id = $2 AND status = 'PENDING'`,
            [result.exportId, scope.schoolId]
          ).catch(() => {});
          throw new DependencyUnavailableError('No pudimos encolar el reporte en este momento. Intenta de nuevo.');
        }
      }
      return result;
    }
    return mutate(scope, 'createExport', key, input, input.context === 'CLASSROOM' ? 'CLASS' : input.context, async (client, schoolDay) => {
      const { query, source } = await reportSource(client, { ...scope, schoolDay }, input);
      const receipt = await services().reports.createExport(scope.schoolId, scope.actorId, query, source);
      return { exportId: receipt.exportId, resourceId: receipt.exportId, fileName: receipt.fileName, format: receipt.format };
    });
  },
  download: (scope, id) => withFamilyTransaction(services().pool, async (client) => {
    const current = await lockAccess(client, scope);
    const { rows } = await client.query<{ download_token: string; report_context: ReportInput['context'] | null }>(
      `SELECT download_token, report_context FROM app.exports WHERE id = $1 AND school_id = $2 AND actor_id = $3 FOR SHARE`,
      [id, scope.schoolId, scope.actorId],
    );
    const file = rows[0];
    if (!file) throw new NotFoundError('Exportación no encontrada.');
    if (file.report_context) assertEnabled(current, file.report_context === 'CLASSROOM' ? 'CLASS' : file.report_context);
    return services().reports.downloadExport(scope.schoolId, scope.actorId, file.download_token, id, client);
  }),
});
