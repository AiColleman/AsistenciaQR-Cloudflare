import { describe, it, expect, beforeEach } from 'vitest';
import { getAppPool } from '../../src/server/db/pool.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { StudentService } from '../../src/server/students/student_service.js';
import { StructureService } from '../../src/server/structure/structure_service.js';
import {
  ForbiddenError,
  ValidationError,
  ConflictError,
  NotFoundError,
} from '../../src/server/contracts/errors.js';

describe('T-STU-03: Matrícula histórica (RF-STU-03, TC-STU-03-P/N)', () => {
  const pool = getAppPool();
  let clock: ControlledTestClock;
  let authService: AuthService;
  let studentService: StudentService;
  let structureService: StructureService;

  const schoolId = '00000000-0000-4000-8000-000000000011';
  const otherSchoolId = '00000000-0000-4000-8000-000000000012';

  const adminEmail = 'admin.stu03@colegio.edu.pe';
  const adminPassword = 'AdminPasswordStu03!';
  let adminAccountId: string;

  const teacherEmail = 'docente.stu03@colegio.edu.pe';
  let teacherAccountId: string;

  let academicYearId: string;
  let section1AId: string;
  let section1BId: string;
  let activeStudentId: string;

  beforeEach(async () => {
    clock = new ControlledTestClock('2026-03-01T08:00:00.000Z');
    authService = new AuthService(pool, clock, 'test-secret-key-for-session-tokens-min-32-chars');
    studentService = new StudentService(pool, clock, authService);
    structureService = new StructureService(pool, clock, authService);

    // 1. Preparar escuelas de prueba
    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Colegio Matrícula Test', 'America/Lima', 'ACTIVE', 'soporte@matricula.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [schoolId]
    );
    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Otro Colegio Test', 'America/Lima', 'ACTIVE', 'soporte@otro.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [otherSchoolId]
    );

    // 2. Limpiar datos de matrículas, alumnos y estructura previa en estas escuelas
    await pool.query(`DELETE FROM app.enrollments WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.students WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.sections WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.shifts WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.grades WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.levels WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);
    await pool.query(`DELETE FROM app.academic_years WHERE school_id IN ($1, $2)`, [schoolId, otherSchoolId]);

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
      ) VALUES ('LOCAL', $1, $1, 'Admin', 'Stu03', TRUE, 1, $2)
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
      ) VALUES ('LOCAL', $1, $1, 'Docente', 'Stu03', TRUE, 1, $2)
      RETURNING id`,
      [teacherEmail, teacherHashed]
    );
    teacherAccountId = teacherRes.rows[0].id;
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, 'TEACHER', '2026-01-01')`,
      [teacherAccountId, schoolId]
    );

    // 4. Crear estructura escolar para la prueba
    const year = await structureService.createYear(adminAccountId, schoolId, {
      name: 'Año Lectivo 2026',
      startDate: '2026-03-01',
      endDate: '2026-12-20',
    });
    academicYearId = year.id;

    const level = await structureService.createStructure(adminAccountId, schoolId, {
      kind: 'LEVEL',
      name: 'Primaria',
      code: 'PRI',
    });
    const shift = await structureService.createStructure(adminAccountId, schoolId, {
      kind: 'SHIFT',
      name: 'Turno Mañana',
      code: 'TM',
      levelId: level.id,
    });
    const grade = await structureService.createStructure(adminAccountId, schoolId, {
      kind: 'GRADE',
      name: '1.° Grado',
      code: '1G',
      levelId: level.id,
    });
    const sec1A = await structureService.createStructure(adminAccountId, schoolId, {
      kind: 'SECTION',
      name: '1.° A',
      code: '1A',
      academicYearId,
      gradeId: grade.id,
      shiftId: shift.id,
    });
    section1AId = sec1A.id;

    const sec1B = await structureService.createStructure(adminAccountId, schoolId, {
      kind: 'SECTION',
      name: '1.° B',
      code: '1B',
      academicYearId,
      gradeId: grade.id,
      shiftId: shift.id,
    });
    section1BId = sec1B.id;

    // 5. Crear estudiante activo
    const student = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'EST-MAT-001',
      givenNames: 'Mateo',
      familyNames: 'Quiroz Vargas',
    });
    activeStudentId = student.id;
  });

  describe('TC-STU-03-P: Escenario Positivo — Matrícula inicial, cambio de sección futuro e inmutabilidad histórica', () => {
    it('debe matricular estudiante en sección 1.° A, transferirlo a 1.° B con fecha efectiva y verificar que las fechas pasadas conservan la sección original', async () => {
      // 1. Matrícula inicial en 1.° A a partir del 2026-03-01
      const enrollment1 = await studentService.createEnrollment(adminAccountId, schoolId, {
        studentId: activeStudentId,
        academicYearId,
        sectionId: section1AId,
        validFrom: '2026-03-01',
        reason: 'Matrícula regular 2026 al inicio del año escolar',
      });

      expect(enrollment1.id).toBeDefined();
      expect(enrollment1.schoolId).toBe(schoolId);
      expect(enrollment1.academicYearId).toBe(academicYearId);
      expect(enrollment1.studentId).toBe(activeStudentId);
      expect(enrollment1.sectionId).toBe(section1AId);
      expect(enrollment1.validFrom).toBe('2026-03-01');
      expect(enrollment1.validTo).toBeNull();
      expect(enrollment1.status).toBe('ACTIVE');
      expect(enrollment1.version).toBe(1);

      // 2. Consulta de pertenencia en fecha pasada (ej. 2026-03-15)
      const sectionAtMarch = await studentService.getEnrollmentAtDate(adminAccountId, schoolId, activeStudentId, '2026-03-15');
      expect(sectionAtMarch).not.toBeNull();
      expect(sectionAtMarch?.sectionId).toBe(section1AId);

      // 3. Cambio de sección: traslado a 1.° B efectivo a partir del 2026-05-01
      const transferRes = await studentService.changeEnrollment(adminAccountId, schoolId, enrollment1.id, {
        newSectionId: section1BId,
        effectiveDate: '2026-05-01',
        expectedVersion: 1,
        reason: 'Reubicación pedagógica de grupo acordada con dirección y tutores',
      });

      // La matrícula anterior se cierra el día previo (2026-04-30) con estado TRANSFERRED y versión 2
      expect(transferRes.previousEnrollment.id).toBe(enrollment1.id);
      expect(transferRes.previousEnrollment.status).toBe('TRANSFERRED');
      expect(transferRes.previousEnrollment.validTo).toBe('2026-04-30');
      expect(transferRes.previousEnrollment.version).toBe(2);

      // La nueva matrícula inicia el 2026-05-01 con estado ACTIVE y versión 1
      expect(transferRes.newEnrollment.id).not.toBe(enrollment1.id);
      expect(transferRes.newEnrollment.sectionId).toBe(section1BId);
      expect(transferRes.newEnrollment.validFrom).toBe('2026-05-01');
      expect(transferRes.newEnrollment.validTo).toBeNull();
      expect(transferRes.newEnrollment.status).toBe('ACTIVE');
      expect(transferRes.newEnrollment.version).toBe(1);

      // 4. DEMOSTRACIÓN DE LA REGLA CRÍTICA:
      // "Cambio de sección futuro no mueve asistencias pasadas"
      // En una fecha pasada (ej. 2026-04-10), el alumno pertenece formalmente a 1.° A
      const pastResolution = await studentService.getEnrollmentAtDate(adminAccountId, schoolId, activeStudentId, '2026-04-10');
      expect(pastResolution?.sectionId).toBe(section1AId);

      // En una fecha posterior al traslado (ej. 2026-05-10), el alumno pertenece formalmente a 1.° B
      const futureResolution = await studentService.getEnrollmentAtDate(adminAccountId, schoolId, activeStudentId, '2026-05-10');
      expect(futureResolution?.sectionId).toBe(section1BId);

      // 5. Historial completo de matrículas ordenado cronológicamente
      const history = await studentService.listEnrollmentHistory(adminAccountId, schoolId, activeStudentId);
      expect(history.length).toBe(2);
      expect(history[0].id).toBe(transferRes.previousEnrollment.id);
      expect(history[0].status).toBe('TRANSFERRED');
      expect(history[1].id).toBe(transferRes.newEnrollment.id);
      expect(history[1].status).toBe('ACTIVE');
    });
  });

  describe('TC-STU-03-N: Escenario Negativo — Solapamientos, inconsistencias, versiones y permisos', () => {
    it('debe rechazar matrícula con rango de fechas solapado para el mismo estudiante con ConflictError', async () => {
      // Matrícula inicial del 2026-03-01 al 2026-06-30
      await studentService.createEnrollment(adminAccountId, schoolId, {
        studentId: activeStudentId,
        academicYearId,
        sectionId: section1AId,
        validFrom: '2026-03-01',
        validTo: '2026-06-30',
        reason: 'Primera matrícula regular',
      });

      // Intento de segunda matrícula que se solapa (2026-05-01 al 2026-10-31)
      await expect(
        studentService.createEnrollment(adminAccountId, schoolId, {
          studentId: activeStudentId,
          academicYearId,
          sectionId: section1BId,
          validFrom: '2026-05-01',
          validTo: '2026-10-31',
          reason: 'Intento de doble matrícula solapada en mismo año',
        })
      ).rejects.toThrow(ConflictError);
    });

    it('debe rechazar rango de fechas inválido (validFrom > validTo) con ValidationError', async () => {
      await expect(
        studentService.createEnrollment(adminAccountId, schoolId, {
          studentId: activeStudentId,
          academicYearId,
          sectionId: section1AId,
          validFrom: '2026-08-01',
          validTo: '2026-03-01', // Fecha fin anterior a fecha inicio
          reason: 'Rango de fechas temporalmente invertido',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar changeEnrollment si la fecha efectiva es anterior o igual al inicio actual con ValidationError', async () => {
      const enrollment = await studentService.createEnrollment(adminAccountId, schoolId, {
        studentId: activeStudentId,
        academicYearId,
        sectionId: section1AId,
        validFrom: '2026-04-01',
        reason: 'Matrícula desde abril',
      });

      // Intento de trasladar con fecha anterior al inicio de la matrícula
      await expect(
        studentService.changeEnrollment(adminAccountId, schoolId, enrollment.id, {
          newSectionId: section1BId,
          effectiveDate: '2026-03-15', // Anterior a validFrom (2026-04-01)
          expectedVersion: 1,
          reason: 'Fecha de traslado retroactiva e inconsistente',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar changeEnrollment si hay desfasaje de expectedVersion con ConflictError', async () => {
      const enrollment = await studentService.createEnrollment(adminAccountId, schoolId, {
        studentId: activeStudentId,
        academicYearId,
        sectionId: section1AId,
        validFrom: '2026-03-01',
        reason: 'Matrícula para prueba de versión',
      });

      await expect(
        studentService.changeEnrollment(adminAccountId, schoolId, enrollment.id, {
          newSectionId: section1BId,
          effectiveDate: '2026-05-01',
          expectedVersion: 99, // Versión obsoleta
          reason: 'Intento de traslado con versión desactualizada',
        })
      ).rejects.toThrow(ConflictError);
    });

    it('debe rechazar changeEnrollment hacia la misma sección actual con ValidationError', async () => {
      const enrollment = await studentService.createEnrollment(adminAccountId, schoolId, {
        studentId: activeStudentId,
        academicYearId,
        sectionId: section1AId,
        validFrom: '2026-03-01',
        reason: 'Matrícula en 1.° A',
      });

      await expect(
        studentService.changeEnrollment(adminAccountId, schoolId, enrollment.id, {
          newSectionId: section1AId, // Misma sección
          effectiveDate: '2026-05-01',
          expectedVersion: 1,
          reason: 'Traslado a la misma sección sin cambio real',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('debe rechazar matricular a un estudiante inactivo con ConflictError', async () => {
      // Desactivar estudiante primero
      await studentService.deactivateStudent(adminAccountId, schoolId, activeStudentId, {
        expectedVersion: 1,
        reason: 'Estudiante retirado temporalmente por viaje',
      });

      await expect(
        studentService.createEnrollment(adminAccountId, schoolId, {
          studentId: activeStudentId,
          academicYearId,
          sectionId: section1AId,
          validFrom: '2026-03-01',
          reason: 'Intento de matricular estudiante inactivo',
        })
      ).rejects.toThrow(ConflictError);
    });

    it('debe rechazar matricular en una sección de otro colegio con NotFoundError', async () => {
      const nonExistentSectionId = '00000000-0000-4000-8000-000000000999';

      await expect(
        studentService.createEnrollment(adminAccountId, schoolId, {
          studentId: activeStudentId,
          academicYearId,
          sectionId: nonExistentSectionId,
          validFrom: '2026-03-01',
          reason: 'Matrícula en sección ajena o inexistente',
        })
      ).rejects.toThrow(NotFoundError);
    });

    it('debe rechazar operaciones de matrícula a usuarios sin rol ADMIN con ForbiddenError', async () => {
      await expect(
        studentService.createEnrollment(teacherAccountId, schoolId, {
          studentId: activeStudentId,
          academicYearId,
          sectionId: section1AId,
          validFrom: '2026-03-01',
          reason: 'Docente intentando crear matrícula sin rol admin',
        })
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
