import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RoleEnum } from '../src/server/contracts/dtos/auth.js';

if (process.argv.includes('--help')) {
  console.log(
    [
      'Uso: npx tsx tools/seed_cloudflare_demo.ts [--code]',
      'Provisiona o verifica de forma idempotente un colegio sintético en Neon (via DATABASE_URL o .dev.vars).',
      'Credenciales, TOTP de administrador y tokens QR se guardan en scratch/cloudflare-demo-access.json (ignorado por git).',
      'Nunca sobrescribe colegios ni cuentas reales ajenas a *.cfdemo@colegio-demo.test.',
    ].join('\n')
  );
  process.exit(0);
}

async function loadDevVarsIfPresent(): Promise<void> {
  const devVarsPath = join(process.cwd(), '.dev.vars');
  let raw: string;
  try {
    raw = await readFile(devVarsPath, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw err;
  }
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

await loadDevVarsIfPresent();

if (!process.env.DATABASE_URL) {
  throw new Error('Falta DATABASE_URL (o entrada equivalente en .dev.vars) para sembrar la demo Cloudflare.');
}
if (!process.env.APP_URL) {
  process.env.APP_URL = 'https://asistencia-escolar-v3.jose-yaranga.workers.dev';
}

const { getAppPool } = await import('../src/server/db/pool.js');
const { AuthService } = await import('../src/server/auth/auth_service.js');
const { CredentialService } = await import('../src/server/credentials/credential_service.js');
const { SystemClock } = await import('../src/server/utils/clock.js');

const pool = getAppPool();
const clock = new SystemClock();
const authService = new AuthService(pool, clock);
const credentialService = new CredentialService(pool, clock, authService);

const scratchDir = join(process.cwd(), 'scratch');
const stateFile = join(scratchDir, 'cloudflare-demo-access.json');

interface DemoAccountRecord {
  id: string;
  role: RoleEnum;
  label: string;
  email: string;
  given?: string;
  family?: string;
}

interface DemoStudentRecord {
  id: string;
  code: string;
  givenNames: string;
  familyNames: string;
  sectionId: string;
  shiftId: string;
  sectionLabel: string;
  credentialId: string;
  qrToken: string;
}

interface CloudflareDemoAccess {
  marker: 'cloudflare-demo-v1';
  schoolId: string;
  schoolName: string;
  academicYearId: string;
  gatePointId: string;
  levels: { primariaId: string; secundariaId: string };
  shifts: { mananaId: string; tardeId: string };
  grades: { primaria4Id: string; secundaria2Id: string };
  sections: { primaria4AId: string; secundaria2BId: string };
  guardianId: string;
  password: string;
  accounts: DemoAccountRecord[];
  students: DemoStudentRecord[];
  adminTotpSecret?: string;
}

const ACCOUNT_DEFS: Array<{ role: RoleEnum; label: string; email: string; given: string; family: string }> = [
  { role: 'ADMIN', label: 'Administrador Demo CF', email: 'admin.cfdemo@colegio-demo.test', given: 'Patricia', family: 'Salazar Demo' },
  { role: 'CONTROL_STAFF', label: 'Control Puerta Demo CF', email: 'puerta.cfdemo@colegio-demo.test', given: 'Jorge', family: 'Ramos Demo' },
  { role: 'TEACHER', label: 'Docente Demo CF', email: 'docente.cfdemo@colegio-demo.test', given: 'Carmen', family: 'Torres Demo' },
  { role: 'GUARDIAN', label: 'Apoderado Demo CF', email: 'apoderado.cfdemo@colegio-demo.test', given: 'Rosa', family: 'Paredes Demo' },
];

async function readExistingState(): Promise<CloudflareDemoAccess | null> {
  try {
    const raw = await readFile(stateFile, 'utf8');
    const parsed = JSON.parse(raw) as CloudflareDemoAccess;
    if (parsed.marker !== 'cloudflare-demo-v1') {
      throw new Error('Archivo scratch/cloudflare-demo-access.json no reconocido.');
    }
    return parsed;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

async function writeState(state: CloudflareDemoAccess): Promise<void> {
  await mkdir(scratchDir, { recursive: true });
  await writeFile(stateFile, JSON.stringify(state, null, 2), { mode: 0o600 });
}

let access = await readExistingState();

if (process.argv.includes('--code')) {
  if (!access?.adminTotpSecret) {
    throw new Error('Primero ejecuta npx tsx tools/seed_cloudflare_demo.ts.');
  }
  console.log(authService.generateTotpCode(access.adminTotpSecret));
  await pool.end();
  process.exit(0);
}

const existingEmails = ACCOUNT_DEFS.map((a) => a.email);
const existingAccRes = await pool.query<{ id: string; email: string }>(
  `SELECT id, email FROM app.accounts WHERE email = ANY($1::text[])`,
  [existingEmails]
);

if (!access && existingAccRes.rows.length > 0) {
  throw new Error(
    'Ya existen cuentas *.cfdemo@colegio-demo.test sin scratch/cloudflare-demo-access.json local. Inspecciona antes de sobrescribir.'
  );
}

if (access) {
  const mismatch = existingAccRes.rows.some(
    (row) => !access!.accounts.some((a) => a.id === row.id && a.email === row.email)
  );
  if (mismatch) {
    throw new Error('Las cuentas en Neon no coinciden con scratch/cloudflare-demo-access.json; abortado sin sobrescribir.');
  }
}

const today = clock.todaySchoolDay('America/Lima');
const yearNum = Number(today.slice(0, 4));
const validFrom = `${yearNum}-01-01`;
const validTo = `${yearNum}-12-31`;

if (!access || existingAccRes.rows.length === 0) {
  const schoolId = access?.schoolId ?? randomUUID();
  const schoolName = 'I.E. Demo Cloudflare · Datos Ficticios';
  const password = access?.password ?? `DemoCF!2026-${randomBytes(4).toString('hex')}`;
  const passwordHash = authService.hashPassword(password);

  const accounts: DemoAccountRecord[] = ACCOUNT_DEFS.map((def) => ({
    id: access?.accounts.find((a) => a.email === def.email)?.id ?? randomUUID(),
    role: def.role,
    label: def.label,
    email: def.email,
    given: def.given,
    family: def.family,
  }));

  const academicYearId = access?.academicYearId ?? randomUUID();
  const primariaId = access?.levels?.primariaId ?? randomUUID();
  const secundariaId = access?.levels?.secundariaId ?? randomUUID();
  const mananaId = access?.shifts?.mananaId ?? randomUUID();
  const tardeId = access?.shifts?.tardeId ?? randomUUID();
  const primaria4Id = access?.grades?.primaria4Id ?? randomUUID();
  const secundaria2Id = access?.grades?.secundaria2Id ?? randomUUID();
  const primaria4AId = access?.sections?.primaria4AId ?? randomUUID();
  const secundaria2BId = access?.sections?.secundaria2BId ?? randomUUID();
  const gatePointId = access?.gatePointId ?? randomUUID();
  const guardianId = access?.guardianId ?? randomUUID();

  const studentDefs = [
    {
      id: randomUUID(),
      code: 'CF-001',
      givenNames: 'Camila',
      familyNames: 'Valverde Soto',
      sectionId: primaria4AId,
      sectionLabel: 'Primaria · 4.° A (Mañana)',
      shiftId: mananaId,
    },
    {
      id: randomUUID(),
      code: 'CF-002',
      givenNames: 'Mateo',
      familyNames: 'Quispe Paredes',
      sectionId: secundaria2BId,
      sectionLabel: 'Secundaria · 2.° B (Tarde)',
      shiftId: tardeId,
    },
    {
      id: randomUUID(),
      code: 'CF-003',
      givenNames: 'Valeria',
      familyNames: 'Huamán Rojas',
      sectionId: primaria4AId,
      sectionLabel: 'Primaria · 4.° A (Mañana)',
      shiftId: mananaId,
    },
  ];

  const admin = accounts.find((a) => a.role === 'ADMIN')!;
  const control = accounts.find((a) => a.role === 'CONTROL_STAFF')!;
  const teacher = accounts.find((a) => a.role === 'TEACHER')!;
  const guardian = accounts.find((a) => a.role === 'GUARDIAN')!;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, gate_enabled, class_enabled, version)
       VALUES ($1, $2, 'America/Lima', 'ACTIVE', 'soporte@colegio-demo.test', TRUE, TRUE, 1)`,
      [schoolId, schoolName]
    );

    for (const acc of accounts) {
      await client.query(
        `INSERT INTO app.accounts (id, auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash)
         VALUES ($1, 'LOCAL', $2, $2, $3, $4, TRUE, 1, $5)`,
        [acc.id, acc.email, acc.given ?? acc.label, acc.family ?? 'Demo', passwordHash]
      );
      await client.query(
        `INSERT INTO app.account_roles (account_id, school_id, role, valid_from, valid_to)
         VALUES ($1, $2, $3, $4, $5)`,
        [acc.id, schoolId, acc.role, validFrom, validTo]
      );
    }

    await client.query(
      `INSERT INTO app.academic_years (id, school_id, name, start_date, end_date, status, version)
       VALUES ($1, $2, $3, $4, $5, 'OPEN', 1)`,
      [academicYearId, schoolId, `Año Lectivo ${yearNum}`, validFrom, validTo]
    );

    await client.query(
      `INSERT INTO app.levels (id, school_id, code, name, version)
       VALUES ($1, $2, 'PRIMARIA', 'Primaria', 1),
              ($3, $2, 'SECUNDARIA', 'Secundaria', 1)`,
      [primariaId, schoolId, secundariaId]
    );

    await client.query(
      `INSERT INTO app.shifts (id, school_id, level_id, code, name, version)
       VALUES ($1, $2, $3, 'MANANA', 'Mañana', 1),
              ($4, $2, $5, 'TARDE', 'Tarde', 1)`,
      [mananaId, schoolId, primariaId, tardeId, secundariaId]
    );

    await client.query(
      `INSERT INTO app.grades (id, school_id, level_id, code, name, version)
       VALUES ($1, $2, $3, '4', '4.°', 1),
              ($4, $2, $5, '2', '2.°', 1)`,
      [primaria4Id, schoolId, primariaId, secundaria2Id, secundariaId]
    );

    await client.query(
      `INSERT INTO app.sections (id, school_id, academic_year_id, grade_id, shift_id, name, version)
       VALUES ($1, $2, $3, $4, $5, 'A', 1),
              ($6, $2, $3, $7, $8, 'B', 1)`,
      [primaria4AId, schoolId, academicYearId, primaria4Id, mananaId, secundaria2BId, secundaria2Id, tardeId]
    );

    await client.query(
      `INSERT INTO app.gate_points (id, school_id, code, name, active, version)
       VALUES ($1, $2, 'P-01', 'Puerta Principal', TRUE, 1)`,
      [gatePointId, schoolId]
    );

    // Horarios de entrada reales configurables por turno (close_time extendido en demo para probar Puerta a cualquier hora)
    await client.query(
      `INSERT INTO app.schedules (id, school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version)
       VALUES
         ($1, $2, 'GATE', 'SHIFT', $3, $4, '07:15:00', '07:45:00', '23:30:00', 'AT_ARRIVAL', 'ACTIVE', 1),
         ($5, $2, 'GATE', 'SHIFT', $6, $4, '12:45:00', '13:15:00', '23:30:00', 'AT_ARRIVAL', 'ACTIVE', 1),
         ($7, $2, 'CLASS', 'SHIFT', $3, $4, '08:00:00', '08:15:00', '12:45:00', 'ROLL_CALL', 'ACTIVE', 1),
         ($8, $2, 'CLASS', 'SHIFT', $6, $4, '13:30:00', '13:45:00', '23:30:00', 'ROLL_CALL', 'ACTIVE', 1)`,
      [randomUUID(), schoolId, mananaId, validFrom, randomUUID(), tardeId, randomUUID(), randomUUID()]
    );

    await client.query(
      `INSERT INTO app.calendar_days (school_id, academic_year_id, date, is_school_day, day_type, description)
       VALUES ($1, $2, $3::date, TRUE, 'REGULAR', 'Día lectivo demo')
       ON CONFLICT (school_id, academic_year_id, date)
       DO UPDATE SET is_school_day = TRUE, day_type = 'REGULAR', description = EXCLUDED.description`,
      [schoolId, academicYearId, today]
    );

    await client.query(
      `INSERT INTO app.section_staff_assignments (school_id, section_id, account_id, role_type, valid_from, valid_to, assigned_by)
       VALUES ($1, $2, $3, 'TUTOR', $4, $5, $6)`,
      [schoolId, primaria4AId, teacher.id, validFrom, validTo, admin.id]
    );

    for (const permission of ['class.start', 'class.request_correction', 'report.export']) {
      await client.query(
        `INSERT INTO app.scope_grants (account_id, permission, scope_type, scope_id, valid_from, valid_to, granted_by, reason)
         VALUES ($1, $2, 'SECTION', $3, $4, $5, $6, 'Demo Cloudflare sintética')`,
        [teacher.id, permission, primaria4AId, validFrom, validTo, admin.id]
      );
    }

    await client.query(
      `INSERT INTO app.scope_grants (account_id, permission, scope_type, scope_id, valid_from, valid_to, granted_by, reason)
       VALUES ($1, 'gate.scan', 'SCHOOL', $2, $3, $4, $5, 'Demo Cloudflare sintética')`,
      [control.id, schoolId, validFrom, validTo, admin.id]
    );

    await client.query(
      `INSERT INTO app.guardians (id, school_id, account_id, given_names, family_names)
       VALUES ($1, $2, $3, $4, $5)`,
      [guardianId, schoolId, guardian.id, guardian.given ?? 'Rosa', guardian.family ?? 'Paredes Demo']
    );

    for (const st of studentDefs) {
      await client.query(
        `INSERT INTO app.students (id, school_id, code, given_names, family_names)
         VALUES ($1, $2, $3, $4, $5)`,
        [st.id, schoolId, st.code, st.givenNames, st.familyNames]
      );
      await client.query(
        `INSERT INTO app.guardian_student_links (school_id, guardian_id, student_id, valid_from, valid_to)
         VALUES ($1, $2, $3, $4, $5)`,
        [schoolId, guardianId, st.id, validFrom, validTo]
      );
      await client.query(
        `INSERT INTO app.enrollments (school_id, academic_year_id, student_id, section_id, valid_from, valid_to)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [schoolId, academicYearId, st.id, st.sectionId, validFrom, validTo]
      );
    }

    await client.query(
      `INSERT INTO app.audit_events (school_id, action, object_type, object_id, reason, details)
       VALUES ($1::uuid, 'CLOUDFLARE_DEMO_CREATED', 'school', $1::text, 'Demo sintética Cloudflare', '{"synthetic":true,"env":"cloudflare-demo"}')`,
      [schoolId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  access = {
    marker: 'cloudflare-demo-v1',
    schoolId,
    schoolName,
    academicYearId,
    gatePointId,
    levels: { primariaId, secundariaId },
    shifts: { mananaId, tardeId },
    grades: { primaria4Id, secundaria2Id },
    sections: { primaria4AId, secundaria2BId },
    guardianId,
    password,
    accounts,
    students: [],
  };
  await writeState(access);

  const mfaLogin = await authService.login({ email: admin.email, password });
  const mfaSetup = await authService.setupMfa(mfaLogin.sessionToken);
  const totpSecret = new URL(mfaSetup.provisioningUri).searchParams.get('secret');
  if (!totpSecret) {
    throw new Error('No se pudo extraer el secreto TOTP de la configuración MFA.');
  }
  const enrollmentCode = await authService.generateTotpCodeForEnrollment(mfaSetup.enrollmentId);
  await authService.verifyMfa(mfaLogin.sessionToken, { code: enrollmentCode });
  await authService.logout(mfaLogin.sessionToken).catch(() => {});
  access.adminTotpSecret = totpSecret;

  for (const st of studentDefs) {
    const issued = await credentialService.issueCredential(admin.id, schoolId, {
      studentId: st.id,
      onlyIfMissing: true,
    });
    access.students.push({
      id: st.id,
      code: st.code,
      givenNames: st.givenNames,
      familyNames: st.familyNames,
      sectionId: st.sectionId,
      shiftId: st.shiftId,
      sectionLabel: st.sectionLabel,
      credentialId: issued.credentialId,
      qrToken: issued.token,
    });
  }
  await writeState(access);
} else {
  // Idempotente: asegurar que hoy figure como día lectivo para la verificación en vivo
  await pool.query(
    `INSERT INTO app.calendar_days (school_id, academic_year_id, date, is_school_day, day_type, description)
     VALUES ($1, $2, $3::date, TRUE, 'REGULAR', 'Día lectivo demo')
     ON CONFLICT (school_id, academic_year_id, date)
     DO UPDATE SET is_school_day = TRUE, day_type = 'REGULAR', description = EXCLUDED.description`,
    [access.schoolId, access.academicYearId, today]
  );
}

console.log(
  JSON.stringify(
    {
      status: 'READY',
      schoolId: access.schoolId,
      schoolName: access.schoolName,
      schoolDay: today,
      gatePointId: access.gatePointId,
      shifts: access.shifts,
      accounts: access.accounts.map(({ role, email, label }) => ({ role, email, label })),
      students: access.students.map(({ code, givenNames, familyNames, sectionLabel }) => ({
        code,
        name: `${givenNames} ${familyNames}`,
        sectionLabel,
      })),
      accessFile: 'scratch/cloudflare-demo-access.json',
      totpCommand: 'npx tsx tools/seed_cloudflare_demo.ts --code',
    },
    null,
    2
  )
);

await pool.end();
