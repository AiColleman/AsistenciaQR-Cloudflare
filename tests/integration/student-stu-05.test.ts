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
  ConflictError,
} from '../../src/server/contracts/errors.js';

describe('T-STU-05: Commit de importación masiva (RF-STU-05, TC-STU-05-P/N)', () => {
  const pool = getAppPool();
  let clock: ControlledTestClock;
  let authService: AuthService;
  let studentService: StudentService;
  let importService: ImportService;

  const schoolId = '00000000-0000-4000-8000-000000000015';
  const otherSchoolId = '00000000-0000-4000-8000-000000000016';

  const adminEmail = 'admin.stu05@colegio.edu.pe';
  const adminPassword = 'AdminPasswordStu05!';
  let adminAccountId: string;

  const teacherEmail = 'docente.stu05@colegio.edu.pe';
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
       VALUES ($1, 'Colegio Commit Import Test', 'America/Lima', 'ACTIVE', 'soporte@commit.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [schoolId]
    );

    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Otro Colegio Commit Test', 'America/Lima', 'ACTIVE', 'soporte@otrocommit.edu.pe', 1)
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
      ) VALUES ('LOCAL', $1, $1, 'Admin', 'Stu05', TRUE, 1, $2)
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
      ) VALUES ('LOCAL', $1, $1, 'Docente', 'Stu05', TRUE, 1, $2)
      RETURNING id`,
      [teacherEmail, teacherHashed]
    );
    teacherAccountId = teacherRes.rows[0].id;
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, 'TEACHER', '2026-01-01')`,
      [teacherAccountId, schoolId]
    );

    // 4. Sembrar un estudiante preexistente para validar la detección de UPDATE y concurrencia
    const existing = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'EST-PRE-01',
      givenNames: 'Mario',
      familyNames: 'Vargas Llosa',
      documentType: 'DNI',
      documentNumber: '71112233',
    });
    existingStudentId = existing.id;
  });

  describe('TC-STU-05-P: Escenario Positivo — Commit atómico, idempotencia y selección explícita', () => {
    it('debe ejecutar commitImport aplicando altas y modificaciones, conservando rechazados e idempotencia total en reintentos', async () => {
      // 1. Preparar CSV con 1 actualización (EST-PRE-01), 2 altas nuevas, y 1 fila inválida (REJECT)
      const csvContent = [
        'student_code,given_names,family_names,document_type,document_number',
        'EST-PRE-01,Mario Alberto,Vargas Llosa Actualizado,DNI,71112233',
        'EST-NEW-01,Rosa,Montero Perez,DNI,82223344',
        'EST-NEW-02,Gabriel,Garcia Marquez,DNI,83334455',
        'X,Invalido,Sin Codigo Suficiente,DNI,99999999', // Debe ser REJECT
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'nomina_alumnos_2026.csv',
        content: csvContent,
      });

      expect(preview.status).toBe('PREVIEWED');
      expect(preview.createdRows).toBe(2);
      expect(preview.updatedRows).toBe(1);
      expect(preview.rejectedRows).toBe(1);

      // 2. Ejecutar commitImport
      const commitResult = await importService.commitImport(adminAccountId, schoolId, {
        jobId: preview.id,
      });

      expect(commitResult.status).toBe('COMMITTED');
      expect(commitResult.createdCount).toBe(2);
      expect(commitResult.updatedCount).toBe(1);
      expect(commitResult.rejectedCount).toBe(1);
      expect(commitResult.skippedCount).toBe(0);

      // 3. Verificar mutación real en app.students
      const rowNew1 = commitResult.rows.find((r) => r.rowKey === 'EST-NEW-01')!;
      expect(rowNew1.status).toBe('COMMITTED');
      const student1 = await studentService.getStudent(adminAccountId, schoolId, rowNew1.studentId!);
      expect(student1.givenNames).toBe('Rosa');
      expect(student1.status).toBe('ACTIVE');
      expect(student1.version).toBe(1);

      const rowNew2 = commitResult.rows.find((r) => r.rowKey === 'EST-NEW-02')!;
      expect(rowNew2.status).toBe('COMMITTED');
      const student2 = await studentService.getStudent(adminAccountId, schoolId, rowNew2.studentId!);
      expect(student2.givenNames).toBe('Gabriel');
      expect(student2.status).toBe('ACTIVE');

      const updatedExisting = await studentService.getStudent(adminAccountId, schoolId, existingStudentId);
      expect(updatedExisting.givenNames).toBe('Mario Alberto');
      expect(updatedExisting.familyNames).toBe('Vargas Llosa Actualizado');
      expect(updatedExisting.version).toBe(2);

      // La fila rechazada no debe existir en app.students
      const rejectedStudent = await pool.query(
        `SELECT id FROM app.students WHERE school_id = $1 AND code = 'X'`,
        [schoolId]
      );
      expect(rejectedStudent.rows.length).toBe(0);

      // 4. Verificar estado del job en app.import_jobs
      const jobInDb = await importService.getImport(adminAccountId, schoolId, preview.id);
      expect(jobInDb.status).toBe('COMMITTED');
      expect(jobInDb.committedAt).not.toBeNull();

      // 5. Verificar auditoría append-only
      const auditRes = await pool.query(
        `SELECT * FROM app.audit_events 
         WHERE school_id = $1 AND object_id = $2 AND action = 'IMPORT_COMMITTED'`,
        [schoolId, preview.id]
      );
      expect(auditRes.rows.length).toBe(1);

      // 6. IDEMPOTENCIA: Reintentar el commit debe devolver el mismo informe reproducible sin duplicar alumnos
      const retryResult = await importService.commitImport(adminAccountId, schoolId, {
        jobId: preview.id,
      });

      expect(retryResult.status).toBe('COMMITTED');
      expect(retryResult.createdCount).toBe(2);
      expect(retryResult.updatedCount).toBe(1);
      expect(retryResult.rejectedCount).toBe(1);

      // Comprobar que no hay duplicación en la base de datos
      const allStudents = await pool.query(
        `SELECT COUNT(*) as cnt FROM app.students WHERE school_id = $1`,
        [schoolId]
      );
      expect(Number(allStudents.rows[0].cnt)).toBe(3); // EST-PRE-01, EST-NEW-01, EST-NEW-02
    });

    it('debe permitir selección explícita de filas marcando las no seleccionadas como SKIPPED', async () => {
      const csvContent = [
        'student_code,given_names,family_names',
        'EST-SEL-01,Alumno,Seleccionado Uno',
        'EST-SEL-02,Alumno,Omitido Dos',
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'seleccion_parcial.csv',
        content: csvContent,
      });

      // Commit seleccionando solo EST-SEL-01
      const commitResult = await importService.commitImport(adminAccountId, schoolId, {
        jobId: preview.id,
        selectedRowKeys: ['EST-SEL-01'],
      });

      expect(commitResult.createdCount).toBe(1);
      expect(commitResult.skippedCount).toBe(1);

      const rowSel1 = commitResult.rows.find((r) => r.rowKey === 'EST-SEL-01')!;
      expect(rowSel1.status).toBe('COMMITTED');
      const s1 = await studentService.getStudent(adminAccountId, schoolId, rowSel1.studentId!);
      expect(s1.givenNames).toBe('Alumno');

      const skippedStudent = await pool.query(
        `SELECT id FROM app.students WHERE school_id = $1 AND code = 'EST-SEL-02'`,
        [schoolId]
      );
      expect(skippedStudent.rows.length).toBe(0);
    });
  });

  describe('TC-STU-05-N: Escenario Negativo — Concurrencia, roles, estado y aislamiento', () => {
    it('debe detectar desfasaje concurrente si los datos del estudiante cambiaron desde el preview y rechazar con ConflictError', async () => {
      const csvContent = [
        'student_code,given_names,family_names',
        'EST-PRE-01,Mario Modificado,Vargas Llosa',
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'concurrencia.csv',
        content: csvContent,
      });

      // Modificación concurrente antes del commit: otro admin altera a EST-PRE-01 incrementando su versión a 2
      await studentService.updateStudent(adminAccountId, schoolId, existingStudentId, {
        expectedVersion: 1,
        givenNames: 'Mario Concurrente',
        reason: 'Actualización concurrente de prueba para verificación',
      });

      // Al intentar hacer commit, la versión del preview (1) ya no coincide con la de la BD (2)
      await expect(
        importService.commitImport(adminAccountId, schoolId, { jobId: preview.id })
      ).rejects.toThrow(ConflictError);
    });

    it('debe rechazar commit con NotFoundError si el job no existe', async () => {
      await expect(
        importService.commitImport(adminAccountId, schoolId, {
          jobId: '00000000-0000-0000-0000-999999999999',
        })
      ).rejects.toThrow(NotFoundError);
    });

    it('debe rechazar commit con ValidationError si el job ya está en estado CANCELLED', async () => {
      const csvContent = [
        'student_code,given_names,family_names',
        'EST-CANCEL-01,Alumno,Cancelado',
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'para_cancelar.csv',
        content: csvContent,
      });

      await pool.query(`UPDATE app.import_jobs SET status = 'CANCELLED' WHERE id = $1`, [preview.id]);

      await expect(
        importService.commitImport(adminAccountId, schoolId, { jobId: preview.id })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar commit si el job pertenece a otra escuela (aislamiento multitenant)', async () => {
      // Crear cuenta admin para otherSchoolId
      const otherAdminRes = await pool.query(
        `INSERT INTO app.accounts (
          auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
        ) VALUES ('LOCAL', 'admin.other.tenant@colegio.edu.pe', 'admin.other.tenant@colegio.edu.pe', 'Admin', 'Other', TRUE, 1, 'hash')
        ON CONFLICT (email) DO UPDATE SET active = TRUE
        RETURNING id`
      );
      const otherAdminId = otherAdminRes.rows[0].id;
      await pool.query(
        `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
         VALUES ($1, $2, 'ADMIN', '2026-01-01')`,
        [otherAdminId, otherSchoolId]
      );

      const csvContent = [
        'student_code,given_names,family_names',
        'EST-OTHER-01,Alumno,Otra Escuela',
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'otra_escuela.csv',
        content: csvContent,
      });

      // Intento de commit desde otherSchoolId por el admin de otherSchoolId
      await expect(
        importService.commitImport(otherAdminId, otherSchoolId, { jobId: preview.id })
      ).rejects.toThrow(NotFoundError);
    });

    it('debe rechazar commit con ForbiddenError si el usuario no tiene rol ADMIN vigente', async () => {
      const csvContent = [
        'student_code,given_names,family_names',
        'EST-PERM-01,Alumno,Permiso',
      ].join('\n');

      const preview = await importService.previewImport(adminAccountId, schoolId, {
        kind: 'STUDENTS',
        fileName: 'permisos.csv',
        content: csvContent,
      });

      await expect(
        importService.commitImport(teacherAccountId, schoolId, { jobId: preview.id })
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
