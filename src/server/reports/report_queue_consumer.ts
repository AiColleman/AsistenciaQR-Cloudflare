import type { Pool, PoolClient } from 'pg';
import { AuthService } from '../auth/auth_service.js';
import { configuredSecret } from '../auth/auth_http.js';
import { ClassroomService } from '../classroom/classroom_service.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../contracts/errors.js';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool, getAppPool } from '../db/pool.js';
import { withFamilyTransaction } from '../families/family_transactions.js';
import type { ReportPrintLayout } from './export_summary.js';
import { ReportService } from './report_service.js';
import { encodeReportBytes, storeReportInR2, type ReportQueueMessage } from './report_storage.js';
import { DashboardService } from '../supervision/dashboard_service.js';
import type { ReportInput, SupervisionAccess } from '../supervision/supervision_http.js';
import { SystemClock } from '../utils/clock.js';

export type { ReportQueueMessage };

export async function buildExportDataSource(
  client: PoolClient,
  dashboard: DashboardService,
  scope: SupervisionAccess,
  input: ReportInput
) {
  const { sections, catalog, label, untakenClassroomLists } = await dashboard.reportScope(client, scope, input);
  const { from, to, context, format, sectionId, studentId } = input;
  const query = { from, to, context, format: format === 'ZIP' ? ('PDF' as const) : format, sectionId, studentId };
  const gate = context !== 'CLASSROOM' ? await dashboard.gateReport(client, scope, input, sections) : undefined;
  const roster = await dashboard.reportRoster(client, scope, input, sections);
  const layout: ReportPrintLayout = {
    kind: studentId ? 'student' : sectionId ? 'section' : input.gradeId ? 'grade' : input.shiftId ? 'shift' : 'school',
    periodPreset: input.periodPreset,
    includeNominal: input.includeNominal,
    sections: catalog,
    roster,
  };
  return {
    query,
    catalog,
    source: {
      transaction: client,
      sectionIds: sections,
      scopeLabel: label,
      records: context === 'GATE' ? gate : undefined,
      gateRecords: context === 'BOTH' ? gate : undefined,
      untakenClassroomLists,
      layout,
      batch: format === 'ZIP',
    },
  };
}

export async function processSingleExportJob(
  pool: Pool,
  bucket: NonNullable<CloudflareRuntimeEnv['REPORTS_BUCKET']>,
  job: ReportQueueMessage,
  secret: string
): Promise<'PROCESSED' | 'SKIPPED'> {
  const rowRes = await pool.query<{
    id: string;
    status: string;
    r2_object_key: string | null;
    request_payload: { input: ReportInput; schoolDay: string } | null;
  }>(
    `SELECT id, status, r2_object_key, request_payload
     FROM app.exports
     WHERE id = $1 AND school_id = $2`,
    [job.exportId, job.schoolId]
  );

  const row = rowRes.rows[0];
  if (!row || row.status !== 'PENDING' || !row.r2_object_key || !row.request_payload?.input) {
    return 'SKIPPED';
  }

  const clock = new SystemClock();
  const auth = new AuthService(pool, clock, secret);
  const dashboard = new DashboardService(pool, clock, new ClassroomService(pool, clock, auth));
  const reports = new ReportService(pool, clock);
  const payload = row.request_payload;

  const artifact = await withFamilyTransaction(pool, async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const schoolRes = await client.query<{ timezone: string; gate_enabled: boolean; class_enabled: boolean }>(
      `SELECT timezone, gate_enabled, class_enabled FROM app.schools WHERE id = $1`,
      [job.schoolId]
    );
    const school = schoolRes.rows[0];
    if (!school) {
      throw new NotFoundError('Institución no encontrada.');
    }
    const scope: SupervisionAccess = {
      actorId: job.actorId,
      schoolId: job.schoolId,
      schoolDay: payload.schoolDay,
      timezone: String(school.timezone),
      token: '',
      gateEnabled: school.gate_enabled === true,
      classEnabled: school.class_enabled === true,
    };
    const { query, source } = await buildExportDataSource(
      client,
      dashboard,
      scope,
      payload.input
    );
    return reports.buildExportArtifact(job.schoolId, job.actorId, query, source);
  });

  const bytes = encodeReportBytes(artifact.mimeType, artifact.fileContent);
  await storeReportInR2(bucket, row.r2_object_key, artifact.mimeType, bytes);

  await pool.query(
    `UPDATE app.exports
     SET status = 'READY', file_name = $3, mime_type = $4, updated_at = NOW()
     WHERE id = $1 AND school_id = $2 AND status = 'PENDING'`,
    [job.exportId, job.schoolId, artifact.fileName, artifact.mimeType]
  );

  return 'PROCESSED';
}

export async function processReportQueueBatch(
  batch: MessageBatch<ReportQueueMessage>,
  rawEnv: unknown
): Promise<void> {
  const cfEnv = (rawEnv ?? {}) as CloudflareRuntimeEnv;
  const bucket = cfEnv.REPORTS_BUCKET;
  if (!bucket) {
    throw new Error('REPORTS_BUCKET binding is not configured.');
  }

  const pool = cfEnv.HYPERDRIVE?.connectionString
    ? createHyperdrivePool(cfEnv.HYPERDRIVE.connectionString)
    : getAppPool();

  const secret =
    (typeof cfEnv.SESSION_SECRET === 'string' && cfEnv.SESSION_SECRET) || configuredSecret();

  for (const message of batch.messages) {
    const job = message.body;
    try {
      await processSingleExportJob(pool, bucket, job, secret);
      message.ack();
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof ForbiddenError || error instanceof ValidationError) {
        await pool
          .query(
            `UPDATE app.exports SET status = 'FAILED', updated_at = NOW()
             WHERE id = $1 AND school_id = $2 AND status = 'PENDING'`,
            [job.exportId, job.schoolId]
          )
          .catch(() => {});
        message.ack();
        continue;
      }
      message.retry({ delaySeconds: 5 });
    }
  }
}
