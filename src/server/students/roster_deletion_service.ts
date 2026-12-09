import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import type { AuthService } from '../auth/auth_service.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../contracts/errors.js';
import type { Clock } from '../utils/clock.js';
import { StudentTransactions, type StudentMutationContext } from './student_transactions.js';

export interface RosterDeletionCounts { enrollments: number; gateEntries: number; classResults: number; studentsToDelete?: number; studentsToKeep?: number; photosToDelete?: number; photoFilesToDelete?: number; qrToDelete?: number; guardianLinksToDelete?: number }
interface Snapshot { name: string; counts: RosterDeletionCounts; fingerprint: string }
export interface RosterDeletionInput { yearName: string; reason: string; previewToken: string; deleteOrphans?: boolean }

// Gate days are shared by a school and shift, so ownership is derived from the
// saved annual sections rather than from a date or student alone.
const targets = `WITH target_sections AS (
  SELECT id FROM app.sections WHERE school_id=$1 AND academic_year_id=$2
), target_sessions AS (
  SELECT id FROM app.class_sessions WHERE school_id=$1 AND section_id IN (SELECT id FROM target_sections)
), target_days AS (
  SELECT DISTINCT e.gate_day_id AS id FROM app.gate_expected e
  JOIN target_sections s ON s.id=e.section_id WHERE e.school_id=$1
)`;
const uniquelyOwnedCorrection = `(c.target_id IS NULL AND EXISTS (
  SELECT 1 FROM app.enrollments e JOIN app.academic_years y ON y.id=e.academic_year_id AND y.school_id=$1
  WHERE e.school_id=$1 AND e.academic_year_id=$2 AND e.student_id=c.student_id
    AND c.school_day BETWEEN y.start_date AND y.end_date AND c.school_day>=e.valid_from AND (e.valid_to IS NULL OR c.school_day<=e.valid_to)
) AND NOT EXISTS (
  SELECT 1 FROM app.enrollments other JOIN app.academic_years y ON y.id=other.academic_year_id AND y.school_id=$1
  WHERE other.school_id=$1 AND other.academic_year_id<>$2 AND other.student_id=c.student_id
    AND c.school_day BETWEEN y.start_date AND y.end_date AND c.school_day>=other.valid_from AND (other.valid_to IS NULL OR c.school_day<=other.valid_to)
))`;

export class AnnualRosterDeletionService {
  private tx: StudentTransactions;
  constructor(private pool: Pool, private clock: Clock, auth: AuthService, private secret: string) {
    this.tx = new StudentTransactions(pool, clock, auth);
  }

  private async snapshot(client: PoolClient, schoolId: string, yearId: string, deleteOrphans = false): Promise<Snapshot> {
    const year = (await client.query(`SELECT name,version,start_date::text,end_date::text FROM app.academic_years WHERE school_id=$1 AND id=$2`, [schoolId, yearId])).rows[0];
    if (!year) throw new NotFoundError('No se encontró el año seleccionado.');

    const ambiguous = await client.query(`${targets}
      SELECT EXISTS (
        SELECT 1 FROM app.gate_expected e JOIN target_days d ON d.id=e.gate_day_id
        JOIN app.sections s ON s.id=e.section_id
        WHERE e.school_id<>$1 OR s.school_id<>$1 OR s.academic_year_id<>$2
      ) OR EXISTS (
        SELECT 1 FROM app.gate_entries g JOIN target_days d ON d.id=g.gate_day_id
        WHERE g.school_id<>$1 OR NOT EXISTS (
          SELECT 1 FROM app.gate_expected e WHERE e.school_id=$1 AND e.gate_day_id=g.gate_day_id
            AND e.student_id=g.student_id AND e.section_id IN (SELECT id FROM target_sections)
        )
      ) OR EXISTS (
        SELECT 1 FROM app.gate_entries g JOIN app.gate_days d ON d.id=g.gate_day_id
        JOIN app.enrollments e ON e.school_id=$1 AND e.academic_year_id=$2 AND e.student_id=g.student_id
        JOIN app.academic_years y ON y.id=e.academic_year_id AND y.school_id=$1
        WHERE g.school_id=$1 AND d.school_id=$1 AND d.school_day BETWEEN y.start_date AND y.end_date
          AND d.school_day>=e.valid_from AND (e.valid_to IS NULL OR d.school_day<=e.valid_to)
          AND NOT EXISTS (SELECT 1 FROM target_days t WHERE t.id=d.id)
      ) OR EXISTS (
        SELECT 1 FROM app.gate_days d JOIN target_days t ON t.id=d.id WHERE d.school_id<>$1
      ) OR EXISTS (
        SELECT 1 FROM app.corrections c
        JOIN app.enrollments e ON e.school_id=$1 AND e.academic_year_id=$2 AND e.student_id=c.student_id
        JOIN app.academic_years y ON y.id=e.academic_year_id AND y.school_id=$1
        WHERE c.school_id=$1 AND c.target_id IS NULL AND c.school_day BETWEEN y.start_date AND y.end_date
          AND c.school_day>=e.valid_from AND (e.valid_to IS NULL OR c.school_day<=e.valid_to)
          AND EXISTS (SELECT 1 FROM app.enrollments other JOIN app.academic_years oy ON oy.id=other.academic_year_id AND oy.school_id=$1
            WHERE other.school_id=$1 AND other.academic_year_id<>$2 AND other.student_id=c.student_id
              AND c.school_day BETWEEN oy.start_date AND oy.end_date AND c.school_day>=other.valid_from AND (other.valid_to IS NULL OR c.school_day<=other.valid_to))
      ) OR EXISTS (
        SELECT 1 FROM app.discrepancies d
        WHERE (d.gate_entry_id IN (SELECT g.id FROM app.gate_entries g WHERE g.gate_day_id IN (SELECT id FROM target_days))
          OR d.class_result_id IN (SELECT c.id FROM app.class_results c WHERE c.session_id IN (SELECT id FROM target_sessions)))
          AND (d.school_id<>$1 OR d.class_session_id NOT IN (SELECT id FROM target_sessions))
        UNION ALL
        SELECT 1 FROM app.discrepancies d WHERE d.class_session_id IN (SELECT id FROM target_sessions)
          AND (d.school_id<>$1 OR (d.gate_entry_id IS NOT NULL AND d.gate_entry_id NOT IN
            (SELECT g.id FROM app.gate_entries g WHERE g.gate_day_id IN (SELECT id FROM target_days)))
          OR (d.class_result_id IS NOT NULL AND d.class_result_id NOT IN
            (SELECT c.id FROM app.class_results c WHERE c.session_id IN (SELECT id FROM target_sessions))))
      ) OR EXISTS (
        SELECT 1 FROM app.class_roster r WHERE r.session_id IN (SELECT id FROM target_sessions) AND r.school_id<>$1
        UNION ALL SELECT 1 FROM app.class_results r WHERE r.session_id IN (SELECT id FROM target_sessions) AND r.school_id<>$1
        UNION ALL SELECT 1 FROM app.session_transfers r WHERE r.session_id IN (SELECT id FROM target_sessions) AND r.school_id<>$1
        UNION ALL SELECT 1 FROM app.corrections c WHERE c.school_id<>$1 AND (c.target_id IN (SELECT id FROM target_days) OR c.target_id IN (SELECT id FROM target_sessions))
      ) OR EXISTS (
        SELECT 1 FROM app.scan_contexts c WHERE (c.gate_day_id IN (SELECT id FROM target_days) OR c.class_session_id IN (SELECT id FROM target_sessions))
          AND (c.school_id<>$1 OR EXISTS (SELECT 1 FROM app.scan_previews p WHERE p.scan_context_id=c.id
            AND (p.school_id<>$1 OR p.context<>c.context OR (p.context='GATE' AND p.target_id IS DISTINCT FROM c.gate_day_id)
              OR (p.context='CLASS' AND p.target_id IS DISTINCT FROM c.class_session_id)))
            OR EXISTS (SELECT 1 FROM app.gate_entries g WHERE g.scan_context_id=c.id AND (g.school_id<>$1 OR g.gate_day_id NOT IN (SELECT id FROM target_days)))
            OR EXISTS (SELECT 1 FROM app.class_results r WHERE r.scan_context_id=c.id AND (r.school_id<>$1 OR r.session_id NOT IN (SELECT id FROM target_sessions)))
            OR EXISTS (SELECT 1 FROM app.scan_previews p JOIN app.gate_entries g ON g.scan_preview_id=p.id
              WHERE p.scan_context_id=c.id AND (g.school_id<>$1 OR g.gate_day_id NOT IN (SELECT id FROM target_days)))
            OR EXISTS (SELECT 1 FROM app.scan_previews p JOIN app.class_results r ON r.scan_preview_id=p.id
              WHERE p.scan_context_id=c.id AND (r.school_id<>$1 OR r.session_id NOT IN (SELECT id FROM target_sessions))))
      ) AS found`, [schoolId, yearId]);
    if (ambiguous.rows[0].found) throw new ConflictError('Hay jornadas de puerta compartidas o sin padrón identificable. No se borró ningún dato.', 'ROSTER_YEAR_AMBIGUOUS');

    const inUse = await client.query(`${targets}
      SELECT EXISTS (SELECT 1 FROM app.scan_contexts c WHERE c.school_id=$1 AND c.active
        AND c.last_activity_at > $3::timestamptz - INTERVAL '5 minutes'
        AND (c.gate_day_id IN (SELECT id FROM target_days) OR c.class_session_id IN (SELECT id FROM target_sessions))) AS found`,
      [schoolId, yearId, this.clock.now().toISOString()]);
    if (inUse.rows[0].found) throw new ConflictError('Hay una toma de asistencia en curso. Espera a que termine antes de borrar.', 'ROSTER_IN_USE');

    const blocked = await client.query(`${targets}
      SELECT EXISTS (SELECT 1 FROM app.privacy_requests p JOIN app.enrollments e ON e.student_id=p.student_id
        WHERE p.school_id=$1 AND e.school_id=$1 AND e.academic_year_id=$2 AND p.has_active_controversy)
      OR EXISTS (SELECT 1 FROM app.corrections c WHERE c.school_id=$1 AND c.evidence_key IS NOT NULL
        AND (c.target_id IN (SELECT id FROM target_days) OR c.target_id IN (SELECT id FROM target_sessions)
          OR ${uniquelyOwnedCorrection})) AS found`, [schoolId, yearId]);
    if (blocked.rows[0].found) throw new ConflictError('El padrón tiene una controversia activa o correcciones con archivos adjuntos. No se borró ningún dato.', 'ROSTER_DELETION_BLOCKED');

    const retention = await client.query(`${targets}
      SELECT EXISTS (SELECT 1 FROM app.retention_policies p WHERE p.school_id=$1 AND p.category='ATTENDANCE' AND p.is_active
        AND (EXISTS (SELECT 1 FROM app.gate_entries g WHERE g.school_id=$1 AND g.gate_day_id IN (SELECT id FROM target_days)
          AND g.observed_at > $3::timestamptz - (p.retention_days * INTERVAL '1 day'))
        OR EXISTS (SELECT 1 FROM app.class_results c WHERE c.school_id=$1 AND c.session_id IN (SELECT id FROM target_sessions)
          AND c.created_at > $3::timestamptz - (p.retention_days * INTERVAL '1 day')))) AS found`, [schoolId, yearId, this.clock.now().toISOString()]);
    if (retention.rows[0].found) throw new ConflictError('La política de conservación activa impide borrar parte de estas asistencias.', 'ROSTER_RETENTION_ACTIVE');

    const data = (await client.query(`${targets}
      SELECT
        (SELECT COUNT(*)::int FROM app.enrollments WHERE school_id=$1 AND academic_year_id=$2) AS enrollments,
        (SELECT COUNT(*)::int FROM app.gate_entries WHERE school_id=$1 AND gate_day_id IN (SELECT id FROM target_days)) AS gate_entries,
        (SELECT COUNT(*)::int FROM app.class_results WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)) AS class_results,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.enrollments WHERE school_id=$1 AND academic_year_id=$2) AS e_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.gate_days WHERE school_id=$1 AND id IN (SELECT id FROM target_days)) AS gd_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||section_id::text||':'||student_id::text||':'||md5(enrollment_snapshot::text)||':'||exempt::text,',' ORDER BY id)),md5('')) FROM app.gate_expected WHERE school_id=$1 AND gate_day_id IN (SELECT id FROM target_days)) AS ge_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.gate_entries WHERE school_id=$1 AND gate_day_id IN (SELECT id FROM target_days)) AS g_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.class_sessions WHERE school_id=$1 AND id IN (SELECT id FROM target_sessions)) AS cs_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.class_results WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)) AS cr_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.class_roster WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)) AS roster_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||status,',' ORDER BY id)),md5('')) FROM app.import_jobs WHERE school_id=$1 AND academic_year_id=$2 AND kind IN ('ROSTER','ENROLLMENTS')) AS import_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||status||':'||archive_ready::text,',' ORDER BY id)),md5('')) FROM app.photo_import_jobs WHERE school_id=$1 AND academic_year_id=$2) AS photo_import_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.session_transfers WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)) AS transfers_hash,
        (SELECT COALESCE(md5(string_agg(id::text||':'||version::text,',' ORDER BY id)),md5('')) FROM app.discrepancies WHERE school_id=$1 AND class_session_id IN (SELECT id FROM target_sessions)) AS discrepancy_hash,
        (SELECT COALESCE(md5(string_agg(c.id::text||':'||c.version::text,',' ORDER BY c.id)),md5('')) FROM app.corrections c
          WHERE c.school_id=$1 AND (c.target_id IN (SELECT id FROM target_days) OR c.target_id IN (SELECT id FROM target_sessions)
            OR ${uniquelyOwnedCorrection})) AS correction_hash`, [schoolId, yearId])).rows[0];
    let cleanup: { students_to_delete: number; students_to_keep: number; photos_to_delete: number; photo_files_to_delete: number; qr_to_delete: number; guardian_links_to_delete: number; fingerprint: string } | undefined;
    if (deleteOrphans) {
      cleanup = (await client.query(`WITH affected AS (
        SELECT DISTINCT s.id,s.version FROM app.students s JOIN app.enrollments e ON e.student_id=s.id
        WHERE s.school_id=$1 AND e.school_id=$1 AND e.academic_year_id=$2
      ), candidates AS (
        SELECT a.id,a.version FROM affected a WHERE NOT EXISTS (
          SELECT 1 FROM app.enrollments e WHERE e.school_id=$1 AND e.student_id=a.id AND e.academic_year_id<>$2)
      ) SELECT (SELECT count(*)::int FROM candidates) AS students_to_delete,
        ((SELECT count(*) FROM affected)-(SELECT count(*) FROM candidates))::int AS students_to_keep,
        (SELECT count(*)::int FROM app.student_photos WHERE student_id IN (SELECT id FROM candidates)) AS photos_to_delete,
        (SELECT count(DISTINCT k)::int FROM app.student_photos p CROSS JOIN LATERAL (VALUES(p.r2_image_key),(p.r2_thumbnail_key)) t(k) WHERE p.student_id IN (SELECT id FROM candidates) AND k IS NOT NULL) AS photo_files_to_delete,
        (SELECT count(*)::int FROM app.student_qr_credentials WHERE student_id IN (SELECT id FROM candidates)) AS qr_to_delete,
        (SELECT count(*)::int FROM app.guardian_student_links WHERE student_id IN (SELECT id FROM candidates)) AS guardian_links_to_delete,
        md5(concat_ws('|',
          (SELECT coalesce(string_agg(id::text||':'||version::text,',' ORDER BY id),'') FROM affected),
          (SELECT coalesce(string_agg(id::text||':'||version::text,',' ORDER BY id),'') FROM candidates),
          (SELECT coalesce(string_agg(e.id::text||':'||e.version::text,',' ORDER BY e.id),'') FROM app.enrollments e WHERE e.student_id IN (SELECT id FROM affected) AND e.academic_year_id<>$2),
          (SELECT coalesce(string_agg(p.id::text||':'||p.version::text||':'||coalesce(p.r2_image_key,'')||':'||coalesce(p.r2_thumbnail_key,''),',' ORDER BY p.id),'') FROM app.student_photos p WHERE p.student_id IN (SELECT id FROM candidates)),
          (SELECT coalesce(string_agg(q.id::text||':'||q.version::text,',' ORDER BY q.id),'') FROM app.student_qr_credentials q WHERE q.student_id IN (SELECT id FROM candidates)),
          (SELECT coalesce(string_agg(g.id::text||':'||g.version::text,',' ORDER BY g.id),'') FROM app.guardian_student_links g WHERE g.student_id IN (SELECT id FROM candidates)),
          (SELECT coalesce(string_agg(f.id::text||':'||coalesce(f.revoked_at::text,'')||':'||coalesce(f.consumed_at::text,''),',' ORDER BY f.id),'') FROM app.family_activation_codes f WHERE f.student_id IN (SELECT id FROM candidates))
        )) AS fingerprint`, [schoolId, yearId])).rows[0];
    }
    const fingerprint = createHash('sha256').update(JSON.stringify({ year, data, deleteOrphans, cleanup })).digest('hex');
    const counts: RosterDeletionCounts = { enrollments: data.enrollments, gateEntries: data.gate_entries, classResults: data.class_results };
    if (cleanup) Object.assign(counts, { studentsToDelete: cleanup.students_to_delete, studentsToKeep: cleanup.students_to_keep,
      photosToDelete: cleanup.photos_to_delete, photoFilesToDelete: cleanup.photo_files_to_delete,
      qrToDelete: cleanup.qr_to_delete, guardianLinksToDelete: cleanup.guardian_links_to_delete });
    return { name: year.name, counts, fingerprint };
  }

  private token(actorId: string, schoolId: string, yearId: string, fingerprint: string): string {
    const payload = Buffer.from(JSON.stringify({ actorId, schoolId, yearId, fingerprint, expires: this.clock.now().getTime() + 600_000 })).toString('base64url');
    const signature = createHmac('sha256', this.secret).update('roster-deletion-preview:').update(payload).digest('base64url');
    return `${payload}.${signature}`;
  }

  private validateToken(token: string, actorId: string, schoolId: string, yearId: string, fingerprint: string): void {
    try {
      const [payload, signature, extra] = token.split('.');
      if (!payload || !signature || extra) throw new Error();
      const expected = createHmac('sha256', this.secret).update('roster-deletion-preview:').update(payload).digest();
      const supplied = Buffer.from(signature, 'base64url');
      if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) throw new Error();
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (parsed.actorId !== actorId || parsed.schoolId !== schoolId || parsed.yearId !== yearId ||
          parsed.fingerprint !== fingerprint || !Number.isFinite(parsed.expires) || parsed.expires <= this.clock.now().getTime()) throw new Error();
    } catch {
      throw new ConflictError('El padrón cambió o la revisión venció. Vuelve a revisar antes de borrar.', 'ROSTER_PREVIEW_STALE');
    }
  }

  async preview(actorId: string, schoolId: string, yearId: string, deleteOrphans = false) {
    return this.tx.run(actorId, schoolId, async client => {
      const snapshot = await this.snapshot(client, schoolId, yearId, deleteOrphans);
      return { year: { id: yearId, name: snapshot.name }, counts: snapshot.counts,
        previewToken: this.token(actorId, schoolId, yearId, snapshot.fingerprint) };
    });
  }

  async remove(actorId: string, schoolId: string, yearId: string, input: RosterDeletionInput, correlationId?: string, context?: StudentMutationContext) {
    if (!context) throw new ForbiddenError('Se requiere una sesión con verificación adicional.');
    if (typeof input.reason !== 'string' || input.reason.trim().length < 10 || input.reason.length > 500 ||
        typeof input.yearName !== 'string' || typeof input.previewToken !== 'string' || input.previewToken.length > 4096) throw new ValidationError('Indica el año y un motivo de al menos 10 caracteres.');
    return this.tx.run(actorId, schoolId, async client => {
      await client.query(`SET LOCAL lock_timeout = '5s'`);
      await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [`structure:${schoolId}`]);
      // Prevent new dependent rows while validating and removing this year's data.
      await client.query(`LOCK TABLE app.academic_years,app.sections,app.enrollments,app.gate_days,app.gate_expected,app.gate_entries,
        app.class_sessions,app.class_roster,app.class_results,app.discrepancies,app.session_transfers,
        app.corrections,app.import_jobs,app.import_rows,app.privacy_requests,app.retention_policies,
        app.scan_contexts,app.scan_previews,app.photo_import_jobs,app.photo_import_items,app.photo_archive_attempts IN SHARE ROW EXCLUSIVE MODE`);
      if (input.deleteOrphans === true) await client.query(`LOCK TABLE app.students,app.student_photos,app.student_qr_credentials,
        app.guardian_student_links,app.family_activation_codes,app.card_batch_items,app.exports,app.exemptions,
        app.telegram_notification_dispatches IN SHARE ROW EXCLUSIVE MODE`);
      const snapshot = await this.snapshot(client, schoolId, yearId, input.deleteOrphans === true);
      if (input.yearName !== snapshot.name) throw new ValidationError('Escribe exactamente el año que deseas borrar.');
      this.validateToken(input.previewToken, actorId, schoolId, yearId, snapshot.fingerprint);

      const photoImportBlocked = await client.query(`SELECT EXISTS (
        SELECT 1 FROM app.photo_import_jobs j WHERE j.school_id=$1 AND j.academic_year_id=$2 AND (
          j.archive_protocol <> 'MULTIPART'
          OR EXISTS (SELECT 1 FROM app.photo_import_items i WHERE i.job_id=j.id AND i.status='PROCESSING')
        )) AS found`, [schoolId, yearId]);
      if (photoImportBlocked.rows[0].found) throw new ConflictError('Hay una carga de fotos en curso o pendiente de recuperación. No se borró el padrón.', 'ROSTER_PHOTO_IMPORT_IN_PROGRESS');

      const orphanIds: string[] = input.deleteOrphans === true ? (await client.query(`SELECT DISTINCT s.id FROM app.students s
        JOIN app.enrollments e ON e.student_id=s.id WHERE s.school_id=$1 AND e.school_id=$1 AND e.academic_year_id=$2
        AND NOT EXISTS (SELECT 1 FROM app.enrollments o WHERE o.school_id=$1 AND o.student_id=s.id AND o.academic_year_id<>$2)`, [schoolId, yearId])).rows.map(row => row.id) : [];
      if (orphanIds.length) {
        const blocked = await client.query(`SELECT
          EXISTS(SELECT 1 FROM app.privacy_requests WHERE student_id=ANY($2::uuid[])) OR
          EXISTS(SELECT 1 FROM app.exports WHERE student_id=ANY($2::uuid[])) OR
          EXISTS(SELECT 1 FROM app.card_batch_items WHERE student_id=ANY($2::uuid[])) OR
          EXISTS(SELECT 1 FROM app.exemptions WHERE student_id=ANY($2::uuid[])) OR
          EXISTS(SELECT 1 FROM app.telegram_notification_dispatches WHERE student_id=ANY($2::uuid[])) OR
          EXISTS(SELECT 1 FROM app.retention_policies WHERE school_id=$1 AND category='CREDENTIALS_PHOTOS' AND is_active) OR
          EXISTS(SELECT 1 FROM app.student_photos p WHERE p.student_id=ANY($2::uuid[]) AND
            ((p.r2_image_key IS NOT NULL AND p.r2_image_key NOT LIKE 'photos/'||p.school_id::text||'/'||p.student_id::text||'/%') OR
             (p.r2_thumbnail_key IS NOT NULL AND p.r2_thumbnail_key NOT LIKE 'photos/'||p.school_id::text||'/'||p.student_id::text||'/%'))) OR
          EXISTS(SELECT 1 FROM app.student_photos p JOIN app.student_photos other
            ON other.id<>p.id AND other.student_id<>ALL($2::uuid[])
            AND (other.r2_image_key IN (p.r2_image_key,p.r2_thumbnail_key) OR other.r2_thumbnail_key IN (p.r2_image_key,p.r2_thumbnail_key))
            WHERE p.student_id=ANY($2::uuid[])) AS found`, [schoolId, orphanIds]);
        if (blocked.rows[0].found) throw new ConflictError('Las fichas tienen archivos, solicitudes o políticas de conservación que requieren revisión. No se borró ningún dato.', 'ROSTER_CLEANUP_BLOCKED');
      }

      await client.query(`${targets} DELETE FROM app.discrepancies WHERE school_id=$1 AND class_session_id IN (SELECT id FROM target_sessions)`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.corrections c WHERE c.school_id=$1 AND (
        c.target_id IN (SELECT id FROM target_days) OR c.target_id IN (SELECT id FROM target_sessions)
        OR ${uniquelyOwnedCorrection})`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.class_results WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.session_transfers WHERE school_id=$1 AND session_id IN (SELECT id FROM target_sessions)`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.class_sessions WHERE school_id=$1 AND id IN (SELECT id FROM target_sessions)`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.gate_entries WHERE school_id=$1 AND gate_day_id IN (SELECT id FROM target_days)`, [schoolId, yearId]);
      await client.query(`${targets} DELETE FROM app.gate_days WHERE school_id=$1 AND id IN (SELECT id FROM target_days)`, [schoolId, yearId]);
      await client.query(`DELETE FROM app.import_jobs WHERE school_id=$1 AND academic_year_id=$2 AND kind IN ('ROSTER','ENROLLMENTS')`, [schoolId, yearId]);
      await client.query(`UPDATE app.photo_archive_attempts SET state='ERASING',updated_at=clock_timestamp()
        WHERE school_id=$1 AND academic_year_id=$2 AND job_id IN (SELECT id FROM app.photo_import_jobs WHERE school_id=$1 AND academic_year_id=$2)`, [schoolId, yearId]);
      await client.query(`DELETE FROM app.photo_import_jobs WHERE school_id=$1 AND academic_year_id=$2`, [schoolId, yearId]);
      await client.query(`DELETE FROM app.enrollments WHERE school_id=$1 AND academic_year_id=$2`, [schoolId, yearId]);
      if (orphanIds.length) {
        const referencedCredentials = await client.query(`SELECT EXISTS(SELECT 1 FROM app.student_qr_credentials q
          WHERE q.student_id=ANY($1::uuid[]) AND (EXISTS(SELECT 1 FROM app.gate_entries g WHERE g.credential_id=q.id)
          OR EXISTS(SELECT 1 FROM app.scan_previews p WHERE p.credential_id=q.id))) AS found`, [orphanIds]);
        if (referencedCredentials.rows[0].found) throw new ConflictError('Una credencial está vinculada a otros registros. No se borró ningún dato.', 'ROSTER_CLEANUP_BLOCKED');
        await client.query(`INSERT INTO app.student_photo_cleanup_jobs(school_id,object_key)
          SELECT $1,keys.key FROM app.student_photos p CROSS JOIN LATERAL (VALUES (p.r2_image_key),(p.r2_thumbnail_key)) keys(key)
          WHERE p.school_id=$1 AND p.student_id=ANY($2::uuid[]) AND keys.key IS NOT NULL
          ON CONFLICT (school_id,object_key) DO UPDATE SET state='PENDING',lease_owner=NULL,lease_until=NULL,available_at=clock_timestamp(),updated_at=clock_timestamp()`, [schoolId, orphanIds]);
        await client.query(`DELETE FROM app.family_activation_codes WHERE school_id=$1 AND student_id=ANY($2::uuid[])`, [schoolId, orphanIds]);
        await client.query(`DELETE FROM app.guardian_student_links WHERE school_id=$1 AND student_id=ANY($2::uuid[])`, [schoolId, orphanIds]);
        await client.query(`DELETE FROM app.student_qr_credentials WHERE school_id=$1 AND student_id=ANY($2::uuid[])`, [schoolId, orphanIds]);
        await client.query(`DELETE FROM app.student_photos WHERE school_id=$1 AND student_id=ANY($2::uuid[])`, [schoolId, orphanIds]);
        await client.query(`DELETE FROM app.students WHERE school_id=$1 AND id=ANY($2::uuid[])`, [schoolId, orphanIds]);
      }
      await client.query(`INSERT INTO app.audit_events(school_id,actor_id,action,object_type,object_id,correlation_id,reason,details)
        VALUES($1,$2,'ANNUAL_ROSTER_DELETED','ACADEMIC_YEAR',$3,$4,$5,$6)`, [schoolId, actorId, yearId, correlationId || randomUUID(), input.reason.trim(), JSON.stringify({ yearName: snapshot.name, counts: snapshot.counts })]);
      return { id: yearId, yearName: snapshot.name, counts: snapshot.counts };
    }, context);
  }
}
