import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { ConflictError } from '../contracts/errors.js';

export interface NewRosterRow {
  rowId: string;
  code: string;
  givenNames: string;
  familyNames: string;
  documentType: string;
  documentNumber: string | null;
  sectionId: string;
  effectiveDate: string;
}

/** Runs inside the caller's locked transaction; never commits independently. */
export async function insertNewRosterBatch(
  client: PoolClient, schoolId: string, yearId: string, rows: NewRosterRow[],
  report: (processed: number) => Promise<void>
): Promise<Map<string, { studentId: string; enrollmentId: string }>> {
  const payload = rows.map(row => ({ ...row, studentId: randomUUID(), enrollmentId: randomUUID() }));
  const documents = new Set<string>();
  for (const row of payload) {
    if (!row.documentNumber) continue;
    const key = `${row.documentType.toUpperCase()}:${row.documentNumber.toUpperCase()}`;
    if (documents.has(key)) throw new ConflictError('Conflicto de documento dentro del lote de importación');
    documents.add(key);
  }
  const existing = await client.query(
    `SELECT code FROM app.students WHERE school_id = $1 AND code = ANY($2::text[]) ORDER BY code FOR UPDATE`,
    [schoolId, payload.map(row => row.code)]
  );
  if (existing.rows.length) throw new ConflictError(`Conflicto de importación: el estudiante '${existing.rows[0].code}' fue creado concurrentemente desde la vista previa`);
  const conflict = await client.query(
    `SELECT s.code FROM app.students s
     JOIN jsonb_to_recordset($2::jsonb) AS r("documentType" text, "documentNumber" text, code text)
       ON UPPER(s.document_type) = UPPER(r."documentType") AND UPPER(s.document_number) = UPPER(r."documentNumber")
     WHERE s.school_id = $1 AND s.code <> r.code LIMIT 1`,
    [schoolId, JSON.stringify(payload)]
  );
  if (conflict.rows.length) throw new ConflictError(`Conflicto de documento: ya está asignado al estudiante '${conflict.rows[0].code}'`);

  for (let start = 0; start < payload.length; start += 100) {
    const batch = payload.slice(start, start + 100);
    const json = JSON.stringify(batch);
    const inserted = await client.query(
      `INSERT INTO app.students (id, school_id, code, given_names, family_names, document_type, document_number, status, version)
       SELECT r."studentId", $1, r.code, r."givenNames", r."familyNames", r."documentType", r."documentNumber", 'ACTIVE', 1
       FROM jsonb_to_recordset($2::jsonb) AS r("studentId" uuid, code text, "givenNames" text, "familyNames" text, "documentType" text, "documentNumber" text)
       WHERE NOT EXISTS (SELECT 1 FROM app.students s WHERE s.school_id = $1 AND s.code <> r.code
         AND UPPER(s.document_type) = UPPER(r."documentType") AND UPPER(s.document_number) = UPPER(r."documentNumber"))
       RETURNING id`,
      [schoolId, json]
    );
    if (inserted.rowCount !== batch.length) throw new ConflictError('Conflicto de documento detectado al guardar el lote');
    const assigned = await client.query(
      `SELECT id FROM app.enrollments WHERE school_id = $1 AND student_id = ANY($2::uuid[])
         AND academic_year_id = $3 AND status = 'ACTIVE' FOR UPDATE`,
      [schoolId, batch.map(row => row.studentId), yearId]
    );
    if (assigned.rows.length) throw new ConflictError('Conflicto de concurrencia: ya existe una asignación activa para el lote');
    await client.query(
      `INSERT INTO app.enrollments (id, school_id, student_id, academic_year_id, section_id, valid_from, valid_to, status, version)
       SELECT r."enrollmentId", $1, r."studentId", $3, r."sectionId", r."effectiveDate", NULL, 'ACTIVE', 1
       FROM jsonb_to_recordset($2::jsonb) AS r("enrollmentId" uuid, "studentId" uuid, "sectionId" uuid, "effectiveDate" date)`,
      [schoolId, json, yearId]
    );
    await report(start + batch.length);
  }
  await client.query(`UPDATE app.import_rows SET commit_status = 'COMMITTED' WHERE id = ANY($1::uuid[])`, [rows.map(row => row.rowId)]);
  return new Map(payload.map(row => [row.rowId, { studentId: row.studentId, enrollmentId: row.enrollmentId }]));
}
