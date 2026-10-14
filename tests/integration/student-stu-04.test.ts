import { describe, it, expect, beforeEach } from 'vitest';
import { getAppPool } from '../../src/server/db/pool.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { StudentService } from '../../src/server/students/student_service.js';
import { ImportService } from '../../src/server/students/import_service.js';
import {
  ForbiddenError,
  ValidationError,
  NotFoundError,
} from '../../src/server/contracts/errors.js';

describe('T-STU-04: Preview de importación masiva (RF-STU-04, TC-STU-04-P/N)', () => {
  const pool = getAppPool();
  let clock: ControlledTestClock;
  let authService: AuthService;
  let studentService: StudentService;
  let importService: ImportService;

  const schoolId = '00000000-0000-4000-8000-000000000013';
  const otherSchoolId = '00000000-0000-4000-8000-000000000014';

  const adminEmail = 'admin.stu04@colegio.edu.pe';
  const adminPassword = 'AdminPasswordStu04!';
  let adminAccountId: string;

  const teacherEmail = 'docente.stu04@colegio.edu.pe';
  let teacherAccountId: string;

  let existingStudentId: string;

  beforeEach(async () => {
    clock = new ControlledTestClock('2026-03-01T08:00:00.000Z');
    authService = new AuthService(pool, clock, 'test-secret-key-for-session-tokens-min-32-chars');
    studentService = new StudentService(pool, clock, authService);
    importService = new ImportService(pool, clock, authService);

    // 1. Preparar escuelas de prueba
    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Colegio Importación Test', 'America/Lima', 'ACTIVE', 'soporte@import.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [schoolId]
    );

    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Otro Colegio Test', 'America/Lima', 'ACTIVE', 'soporte@otro.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [otherSchoolId]
    );

    // 2. Limpiar datos de importación y alumnos en estas escuelas
    await pool.query(`DELETE FROM app.import_jobs WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.students WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);

    // 3. Crear cuentas de prueba
    const emails = [adminEmail, teacherEmail];
    await pool.query(
      `DELETE FROM app.account_roles WHERE account_id IN (
        SELECT id FROM app.accounts WHERE email = ANY($1)
      )`,
      [emails]
    );
    await pool.query(`DELETE FROM app.accounts WHERE email = ANY($1)`, [emails]);

    const adminHashed = authService.hashPassword(adminPassword);
    const adminRes = await pool.query(
      `INSERT INTO app.accounts (
        auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
      ) VALUES ('LOCAL', $1, $1, 'Admin', 'Stu04', TRUE, 1, $2)
      RETURNING id`,
      [adminEmail, adminHashed]
    );
    adminAccountId = adminRes.rows[0].id;
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, 'ADMIN', '2026-01-01')`,
      [adminAccountId, schoolId]
    );

    const teacherHashed = authService.hashPassword(adminPassword);
    const teacherRes = await pool.query(
      `INSERT INTO app.accounts (
        auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
      ) VALUES ('LOCAL', $1, $1, 'Docente', 'Stu04', TRUE, 1, $2)
      RETURNING id`,
      [teacherEmail, teacherHashed]
    );
    teacherAccountId = teacherRes.rows[0].id;
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, 'TEACHER', '2026-01-01')`,
      [teacherAccountId, schoolId]
    );

    // 4. Sembrar un estudiante preexistente para validar la detección de UPDATE
    const existing = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'EST-EXIST-01',
      givenNames: 'Carlos',
      familyNames: 'Mendoza Rojas',
      documentNumber: '70112233',
    });
    existingStudentId = existing.id;
  });

  describe('TC-STU-04-P: Escenario Positivo — Ticket de carga, validación por fila y reporte reproducible', () => {
    it('debe generar ticket de carga, procesar preview clasificando altas, modificaciones y rechazos sin mutar el padrón', async () => {
      // 1. Crear ticket de carga previa
      const ticket = await importService.createUploadTicket(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'nomina_alumnos_2026.csv',
        byteSize: 1024 * 50, // 50 KB
      });

      expect(ticket.ticketId).toBeDefined();
      expect(ticket.uploadUrl).toContain(`/api/imports/upload?ticket=`);
      expect(new Date(ticket.expiresAt).getTime()).toBeGreaterThan(clock.now().getTime());

      // 2. CSV de prueba con variedad de casos:
      // Fila 1: Alta nueva válida (CREATE)
      // Fila 2: Alta nueva válida (CREATE)
      // Fila 3: Código ya existente en la BD (UPDATE)
      // Fila 4: Primer código EST-DUP (CREATE)
      // Fila 5: Segundo código EST-DUP duplicado en el mismo archivo (REJECT)
      // Fila 6: Código demasiado corto (REJECT)
      // Fila 7: Nombres vacíos (REJECT)
      const csvContent = [
        'student_code,given_names,family_names,document_type,document_number',
        'EST-NEW-001,Lucía,Paredes Soto,DNI,71223344',
        'EST-NEW-002,Mateo,Alvarado Paz,DNI,72334455',
        'EST-EXIST-01,Carlos Daniel,Mendoza Rojas,DNI,70112233',
        'EST-DUP,Estudiante Uno,Torres Ramos,DNI,73445566',
        'EST-DUP,Estudiante Dos,Torres Ramos,DNI,73445567',
        'AB,Corto,Invalido,DNI,74556677',
        'EST-NONAME,,Solo Apellidos,DNI,75667788',
      ].join('\n');

      // 3. Ejecutar previewImport
      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'nomina_alumnos_2026.csv',
        content: csvContent,
      });

      expect(preview.id).toBeDefined();
      expect(preview.status).toBe('PREVIEWED');
      expect(preview.totalRows).toBe(7);
      expect(preview.createdRows).toBe(3); // EST-NEW-001, EST-NEW-002, primer EST-DUP
      expect(preview.updatedRows).toBe(1); // EST-EXIST-01
      expect(preview.rejectedRows).toBe(3); // segundo EST-DUP, AB, EST-NONAME

      // Verificar fila por fila
      const rows = preview.rows;
      expect(rows[0].action).toBe('CREATE');
      expect(rows[0].rowKey).toBe('EST-NEW-001');

      expect(rows[1].action).toBe('CREATE');
      expect(rows[1].rowKey).toBe('EST-NEW-002');

      expect(rows[2].action).toBe('UPDATE');
      expect(rows[2].rowKey).toBe('EST-EXIST-01');
      expect(rows[2].details?.existingStudentId).toBe(existingStudentId);

      expect(rows[3].action).toBe('CREATE');
      expect(rows[3].rowKey).toBe('EST-DUP');

      expect(rows[4].action).toBe('REJECT');
      expect(rows[4].validationError).toContain('duplicado dentro del mismo archivo');

      expect(rows[5].action).toBe('REJECT');
      expect(rows[5].validationError).toContain('Código de estudiante inválido');

      expect(rows[6].action).toBe('REJECT');
      expect(rows[6].validationError).toContain('Nombres y apellidos son campos obligatorios');

      // 4. DEMOSTRACIÓN DE LA REGLA DE NO-MUTACIÓN:
      // En la base de datos `app.students` solo debe seguir existiendo el estudiante original preexistente
      const dbStudentsRes = await pool.query(
        `SELECT COUNT(*)::int AS count FROM app.students WHERE school_id = $1`,
        [schoolId]
      );
      expect(dbStudentsRes.rows[0].count).toBe(1);

      // 5. Consulta idempotente y reproducible con getImport
      const fetchedJob = await importService.getImport(adminAccountId, schoolId, preview.id);
      expect(fetchedJob.id).toBe(preview.id);
      expect(fetchedJob.totalRows).toBe(7);
      expect(fetchedJob.rows.length).toBe(7);
    });
  });

  describe('TC-STU-04-N: Escenario Negativo — Sanitización contra fórmulas, encabezados incompatibles y seguridad', () => {
    it('debe rechazar archivo con inyección de fórmulas de hoja de cálculo (=, +, @, |) con ValidationError', async () => {
      // Inyección de comando estilo Excel / DDE
      const maliciousCsv = [
        'student_code,given_names,family_names,document_type,document_number',
        '=cmd|\' /C calc\'!A0,Hacker,Prueba,DNI,12345678',
      ].join('\n');

      await expect(
        importService.previewImport(adminAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'malicioso.csv',
          content: maliciousCsv,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar archivo con fórmula que comience con @ o + con ValidationError', async () => {
      const maliciousCsv = [
        'student_code,given_names,family_names,document_type,document_number',
        'EST-001,@SUM(1+1),Prueba,DNI,12345678',
      ].join('\n');

      await expect(
        importService.previewImport(adminAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'malicioso_suma.csv',
          content: maliciousCsv,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar plantilla con encabezados obligatorios faltantes con ValidationError', async () => {
      const invalidHeaderCsv = [
        'codigo,nombre,apellido', // No corresponden a student_code, given_names, family_names
        'EST-001,Juan,Perez',
      ].join('\n');

      await expect(
        importService.previewImport(adminAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'encabezados_incorrectos.csv',
          content: invalidHeaderCsv,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar archivo vacío o sin filas de datos con ValidationError', async () => {
      await expect(
        importService.previewImport(adminAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'vacio.csv',
          content: 'student_code,given_names,family_names\n',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar archivo que supere el tamaño máximo de 10 MB con ValidationError', async () => {
      const oversizedBuffer = Buffer.alloc(11 * 1024 * 1024, 'a');

      await expect(
        importService.previewImport(adminAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'pesado.csv',
          content: oversizedBuffer,
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar operaciones de importación a usuarios sin rol ADMIN con ForbiddenError', async () => {
      await expect(
        importService.createUploadTicket(teacherAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'test.csv',
          byteSize: 1024,
        })
      ).rejects.toThrow(ForbiddenError);

      await expect(
        importService.previewImport(teacherAccountId, schoolId, {
          kind: 'STUDENTS',
          fileName: 'test.csv',
          content: 'student_code,given_names,family_names\nEST-01,A,B',
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it('debe rechazar getImport de un trabajo inexistente con NotFoundError', async () => {
      const nonExistentId = '00000000-0000-4000-8000-000000000999';

      await expect(
        importService.getImport(adminAccountId, schoolId, nonExistentId)
      ).rejects.toThrow(NotFoundError);
    });
  });
});
