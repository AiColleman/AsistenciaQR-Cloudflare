import { describe, it, expect, beforeEach } from 'vitest';
import { getAppPool } from '../../src/server/db/pool.js';
import { ControlledTestClock } from '../../src/server/utils/clock.js';
import { AuthService } from '../../src/server/auth/auth_service.js';
import { StructureService } from '../../src/server/structure/structure_service.js';
import { StudentService } from '../../src/server/students/student_service.js';
import { CredentialService } from '../../src/server/credentials/credential_service.js';
import { ClassroomService } from '../../src/server/classroom/classroom_service.js';
import { OperationService } from '../../src/server/operations/operation_service.js';
import { OutboxService } from '../../src/server/operations/outbox_service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  ConflictError,
} from '../../src/server/contracts/errors.js';

const pool = getAppPool();

describe('T-CLA-05: Puntualidad por procedimiento en aula (RF-CLA-05, TC-CLA-05-P/N)', () => {
  let clock: ControlledTestClock;
  let authService: AuthService;
  let structureService: StructureService;
  let studentService: StudentService;
  let credentialService: CredentialService;
  let operationService: OperationService;
  let outboxService: OutboxService;
  let classroomService: ClassroomService;

  const schoolId = '00000000-0000-4000-8000-000000000055';
  const adminEmail = 'admin.cla05@colegio-test.edu.pe';
  const teacherRollCallEmail = 'docente.rollcall.cla05@colegio-test.edu.pe';
  const teacherArrivalEmail = 'docente.arrival.cla05@colegio-test.edu.pe';
  const teacherForeignEmail = 'docente.ajeno.cla05@colegio-test.edu.pe';

  let adminAccountId: string;
  let teacherRollCallAccountId: string;
  let teacherArrivalAccountId: string;
  let teacherForeignAccountId: string;

  let academicYearId: string;
  let shiftMananaId: string;
  let sectionRollCallId: string;
  let sectionArrivalId: string;

  let sessionRollCallId: string;
  let sessionArrivalId: string;
  let scanContextRollCallId: string;
  let scanContextArrivalId: string;

  let student1Id: string;
  let student2Id: string;
  let studentArrival1Id: string;
  let studentArrival2Id: string;

  let token1: string;
  let token2: string;
  let tokenArrival1: string;
  let tokenArrival2: string;

  const mockPdfGenerator = {
    async generateCardPdf(params: {
      schoolId: string;
      studentId: string;
      credentialId: string;
      token: string;
    }) {
      return {
        artifactPath: `/storage/schools/${params.schoolId}/cards/${params.credentialId}.pdf`,
        checksum: 'mock-sha256-checksum',
      };
    },
  };

  async function createAccount(
    email: string,
    pass: string,
    role: string,
    gNames: string,
    fNames: string
  ) {
    const passwordHash = authService.hashPassword(pass);
    const res = await pool.query(
      `INSERT INTO app.accounts (
        auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
      ) VALUES ('LOCAL', $1, $1, $2, $3, TRUE, 1, $4)
      ON CONFLICT (email) DO UPDATE SET password_hash = $4, active = TRUE
      RETURNING id`,
      [email, gNames, fNames, passwordHash]
    );
    const id = res.rows[0].id;
    await pool.query(`DELETE FROM app.account_roles WHERE account_id = $1`, [id]);
    await pool.query(
      `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
       VALUES ($1, $2, $3, '2026-01-01')`,
      [id, schoolId, role]
    );
    return { id, email };
  }

  beforeEach(async () => {
    // Reloj base a las 09:30 AM (después del umbral de tardanza de 08:15 AM)
    clock = new ControlledTestClock('2026-03-02T14:30:00.000Z'); // 14:30 UTC = 09:30 Lima (UTC-5)
    authService = new AuthService(pool, clock, 'test-secret-key-for-session-tokens-min-32-chars');
    structureService = new StructureService(pool, clock, authService);
    studentService = new StudentService(pool, clock, authService);
    credentialService = new CredentialService(pool, clock, authService, mockPdfGenerator);
    operationService = new OperationService(pool, clock, authService);
    outboxService = new OutboxService(pool);
    classroomService = new ClassroomService(
      pool,
      clock,
      authService,
      structureService,
      studentService,
      operationService,
      outboxService
    );

    // 1. Escuela
    await pool.query(
      `INSERT INTO app.schools (id, name, timezone, status, support_contact, version)
       VALUES ($1, 'Colegio Punctuality Test', 'America/Lima', 'ACTIVE', 'soporte@cla05.edu.pe', 1)
       ON CONFLICT (id) DO NOTHING`,
      [schoolId]
    );

    // 2. Limpieza
    await pool.query(`DELETE FROM app.event_deliveries WHERE event_id IN (SELECT event_id FROM app.outbox_events WHERE school_id = $1)`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.outbox_events WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.idempotency_records WHERE actor_id IN (SELECT id FROM app.accounts WHERE email LIKE '%cla05%')`).catch(() => {});
    await pool.query(`DELETE FROM app.audit_events WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.class_results WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.scan_previews WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.scan_contexts WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.student_qr_credentials WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.class_roster WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.class_sessions WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.section_staff_assignments WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.calendar_days WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.schedules WHERE school_id = $1`, [schoolId]).catch(() => {});
    await pool.query(`DELETE FROM app.enrollments WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.students WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.sections WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.shifts WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.grades WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.levels WHERE school_id = $1`, [schoolId]);
    await pool.query(`DELETE FROM app.academic_years WHERE school_id = $1`, [schoolId]);

    // 3. Cuentas
    const admin = await createAccount(adminEmail, 'AdminPass123!', 'ADMIN', 'Admin', 'CLA05');
    const teacherRC = await createAccount(teacherRollCallEmail, 'TeacherRCPass123!', 'TEACHER', 'Docente', 'RollCall');
    const teacherArr = await createAccount(teacherArrivalEmail, 'TeacherArrPass123!', 'TEACHER', 'Docente', 'Arrival');
    const teacherFor = await createAccount(teacherForeignEmail, 'TeacherForPass123!', 'TEACHER', 'Docente', 'Ajeno');

    adminAccountId = admin.id;
    teacherRollCallAccountId = teacherRC.id;
    teacherArrivalAccountId = teacherArr.id;
    teacherForeignAccountId = teacherFor.id;

    // 4. Estructura escolar
    const yearRes = await pool.query(
      `INSERT INTO app.academic_years (school_id, name, start_date, end_date, status, version)
       VALUES ($1, '2026', '2026-03-01', '2026-12-20', 'OPEN', 1)
       RETURNING id`,
      [schoolId]
    );
    academicYearId = yearRes.rows[0].id;

    const levelRes = await pool.query(
      `INSERT INTO app.levels (school_id, name, code, version)
       VALUES ($1, 'Primaria', 'PRI', 1)
       RETURNING id`,
      [schoolId]
    );
    const levelId = levelRes.rows[0].id;

    const shiftRes = await pool.query(
      `INSERT INTO app.shifts (school_id, level_id, name, code, version)
       VALUES ($1, $2, 'Turno Mañana', 'TM', 1)
       RETURNING id`,
      [schoolId, levelId]
    );
    shiftMananaId = shiftRes.rows[0].id;

    const gradeRes = await pool.query(
      `INSERT INTO app.grades (school_id, level_id, name, code, version)
       VALUES ($1, $2, '5to Grado Primaria', '5PRI', 1)
       RETURNING id`,
      [schoolId, levelId]
    );
    const gradeId = gradeRes.rows[0].id;

    // Sección 1: ROLL_CALL
    const secRCRes = await pool.query(
      `INSERT INTO app.sections (school_id, academic_year_id, grade_id, shift_id, name, code, version)
       VALUES ($1, $2, $3, $4, '5A (ROLL_CALL)', '5A', 1)
       RETURNING id`,
      [schoolId, academicYearId, gradeId, shiftMananaId]
    );
    sectionRollCallId = secRCRes.rows[0].id;

    // Sección 2: AT_ARRIVAL
    const secArrRes = await pool.query(
      `INSERT INTO app.sections (school_id, academic_year_id, grade_id, shift_id, name, code, version)
       VALUES ($1, $2, $3, $4, '5B (AT_ARRIVAL)', '5B', 1)
       RETURNING id`,
      [schoolId, academicYearId, gradeId, shiftMananaId]
    );
    sectionArrivalId = secArrRes.rows[0].id;

    // Asignaciones docentes
    await pool.query(
      `INSERT INTO app.section_staff_assignments (
        school_id, section_id, account_id, role_type, valid_from, assigned_by, status
      ) VALUES ($1, $2, $3, 'TUTOR', '2026-01-01', $4, 'ACTIVE')`,
      [schoolId, sectionRollCallId, teacherRollCallAccountId, adminAccountId]
    );

    await pool.query(
      `INSERT INTO app.section_staff_assignments (
        school_id, section_id, account_id, role_type, valid_from, assigned_by, status
      ) VALUES ($1, $2, $3, 'TUTOR', '2026-01-01', $4, 'ACTIVE')`,
      [schoolId, sectionArrivalId, teacherArrivalAccountId, adminAccountId]
    );

    // Horario para Sección ROLL_CALL (late_from: 08:15:00)
    await pool.query(
      `INSERT INTO app.schedules (
        school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
      ) VALUES (
        $1, 'CLASS', 'SECTION', $2, '2026-01-01', '07:45:00', '08:15:00', '13:30:00', 'ROLL_CALL', 'ACTIVE', 1
      )`,
      [schoolId, sectionRollCallId]
    );

    // Horario para Sección AT_ARRIVAL (late_from: 08:15:00)
    await pool.query(
      `INSERT INTO app.schedules (
        school_id, context, scope_type, scope_id, effective_from, open_time, late_from, close_time, punctuality_mode, status, version
      ) VALUES (
        $1, 'CLASS', 'SECTION', $2, '2026-01-01', '07:45:00', '08:15:00', '13:30:00', 'AT_ARRIVAL', 'ACTIVE', 1
      )`,
      [schoolId, sectionArrivalId]
    );

    // Estudiantes ROLL_CALL
    const stu1 = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'STU-CLA05-01',
      givenNames: 'Mateo',
      familyNames: 'Castillo',
    });
    student1Id = stu1.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, academic_year_id, section_id, student_id, status, valid_from, version)
       VALUES ($1, $2, $3, $4, 'ACTIVE', '2026-03-01', 1)`,
      [schoolId, academicYearId, sectionRollCallId, student1Id]
    );

    const stu2 = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'STU-CLA05-02',
      givenNames: 'Valeria',
      familyNames: 'Mendoza',
    });
    student2Id = stu2.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, academic_year_id, section_id, student_id, status, valid_from, version)
       VALUES ($1, $2, $3, $4, 'ACTIVE', '2026-03-01', 1)`,
      [schoolId, academicYearId, sectionRollCallId, student2Id]
    );

    // Estudiantes AT_ARRIVAL
    const stuArr1 = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'STU-CLA05-ARR1',
      givenNames: 'Joaquin',
      familyNames: 'Rios',
    });
    studentArrival1Id = stuArr1.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, academic_year_id, section_id, student_id, status, valid_from, version)
       VALUES ($1, $2, $3, $4, 'ACTIVE', '2026-03-01', 1)`,
      [schoolId, academicYearId, sectionArrivalId, studentArrival1Id]
    );

    const stuArr2 = await studentService.createStudent(adminAccountId, schoolId, {
      code: 'STU-CLA05-ARR2',
      givenNames: 'Camila',
      familyNames: 'Flores',
    });
    studentArrival2Id = stuArr2.id;
    await pool.query(
      `INSERT INTO app.enrollments (school_id, academic_year_id, section_id, student_id, status, valid_from, version)
       VALUES ($1, $2, $3, $4, 'ACTIVE', '2026-03-01', 1)`,
      [schoolId, academicYearId, sectionArrivalId, studentArrival2Id]
    );

    // Credenciales QR
    const card1 = await credentialService.issueCredential(adminAccountId, schoolId, { studentId: student1Id });
    token1 = card1.token;

    const card2 = await credentialService.issueCredential(adminAccountId, schoolId, { studentId: student2Id });
    token2 = card2.token;

    const cardArr1 = await credentialService.issueCredential(adminAccountId, schoolId, { studentId: studentArrival1Id });
    tokenArrival1 = cardArr1.token;

    const cardArr2 = await credentialService.issueCredential(adminAccountId, schoolId, { studentId: studentArrival2Id });
    tokenArrival2 = cardArr2.token;

    // Iniciar sesión ROLL_CALL
    const sessionsRC = await classroomService.listClassSessions(teacherRollCallAccountId, schoolId, {
      schoolDay: '2026-03-02',
      sectionId: sectionRollCallId,
    });
    const sRC = sessionsRC.items[0];
    const startedRC = await classroomService.startClassSession(
      teacherRollCallAccountId,
      schoolId,
      sRC.id,
      { expectedVersion: sRC.version }
    );
    sessionRollCallId = startedRC.id;

    const scanCtxRC = await classroomService.createScanContext(teacherRollCallAccountId, schoolId, {
      classSessionId: sessionRollCallId,
    });
    scanContextRollCallId = scanCtxRC.id;

    // Iniciar sesión AT_ARRIVAL
    const sessionsArr = await classroomService.listClassSessions(teacherArrivalAccountId, schoolId, {
      schoolDay: '2026-03-02',
      sectionId: sectionArrivalId,
    });
    const sArr = sessionsArr.items[0];
    const startedArr = await classroomService.startClassSession(
      teacherArrivalAccountId,
      schoolId,
      sArr.id,
      { expectedVersion: sArr.version }
    );
    sessionArrivalId = startedArr.id;

    const scanCtxArr = await classroomService.createScanContext(teacherArrivalAccountId, schoolId, {
      classSessionId: sessionArrivalId,
    });
    scanContextArrivalId = scanCtxArr.id;
  });

  describe('TC-CLA-05-P: Aceptación Positiva de Puntualidad por Procedimiento', () => {
    it('ROLL_CALL: permite marcar ON_TIME aunque la lectura del carnet sea posterior al horario (09:30 AM vs 08:15 AM)', async () => {
      // 09:30 AM Lima es posterior al umbral late_from (08:15 AM)
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });

      // Confirmación con puntualidad declarada ON_TIME por el docente que pasa lista
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
        declaredPunctuality: 'ON_TIME',
        observation: 'Presente en aula al momento de pasar lista',
      });

      expect(record.state).toBe('PRESENT');
      expect(record.punctuality).toBe('ON_TIME');
      expect(record.timeSource).toBe('DECLARED');
      expect(record.studentId).toBe(student1Id);

      // Verificación en base de datos
      const res = await classroomService.getClassResult(teacherRollCallAccountId, schoolId, record.id);
      expect(res.punctuality).toBe('ON_TIME');
      expect(res.timeSource).toBe('DECLARED');
    });

    it('AT_ARRIVAL: determina puntualidad automáticamente por umbral horario del aula (SERVER_OBSERVED)', async () => {
      // Caso 1: Escaneo a las 08:05 AM (antes del umbral 08:15 AM) -> ON_TIME
      clock.set('2026-03-02T13:05:00.000Z'); // 08:05 AM Lima
      const previewEarly = await classroomService.previewQr(teacherArrivalAccountId, schoolId, {
        scanContextId: scanContextArrivalId,
        token: tokenArrival1,
      });
      expect(previewEarly.suggestedPunctuality).toBe('ON_TIME');

      const recordEarly = await classroomService.confirmClass(teacherArrivalAccountId, schoolId, {
        previewId: previewEarly.id,
      });
      expect(recordEarly.punctuality).toBe('ON_TIME');
      expect(recordEarly.timeSource).toBe('SERVER_OBSERVED');

      // Caso 2: Escaneo a las 08:25 AM (después del umbral 08:15 AM) -> LATE
      clock.set('2026-03-02T13:25:00.000Z'); // 08:25 AM Lima
      const previewLate = await classroomService.previewQr(teacherArrivalAccountId, schoolId, {
        scanContextId: scanContextArrivalId,
        token: tokenArrival2,
      });
      expect(previewLate.suggestedPunctuality).toBe('LATE');

      const recordLate = await classroomService.confirmClass(teacherArrivalAccountId, schoolId, {
        previewId: previewLate.id,
      });
      expect(recordLate.punctuality).toBe('LATE');
      expect(recordLate.timeSource).toBe('SERVER_OBSERVED');
    });

    it('declarePunctuality: docente actualiza resultado UNDETERMINED a LATE con motivo y hora de llegada declarada', async () => {
      // Inicialmente en ROLL_CALL, confirmación sin declarar puntualidad -> UNDETERMINED
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token2,
      });
      const initialRecord = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });
      expect(initialRecord.punctuality).toBe('UNDETERMINED');
      expect(initialRecord.version).toBe(1);

      // Docente declara puntualidad LATE con motivo
      const updatedRecord = await classroomService.declarePunctuality(
        teacherRollCallAccountId,
        schoolId,
        initialRecord.id,
        {
          punctuality: 'LATE',
          observation: 'Llegó a las 08:35 con tardanza justificada por tráfico',
          declaredArrivalAt: '2026-03-02T13:35:00.000Z',
        }
      );

      expect(updatedRecord.punctuality).toBe('LATE');
      expect(updatedRecord.timeSource).toBe('DECLARED');
      expect(updatedRecord.effectiveArrivalAt).toBe('2026-03-02T13:35:00.000Z');
      expect(updatedRecord.version).toBe(2);

      // Verificación del evento de auditoría append-only
      const audit = await pool.query(
        `SELECT * FROM app.audit_events
         WHERE school_id = $1 AND action = 'CLASSROOM_PUNCTUALITY_DECLARED' AND object_id = $2`,
        [schoolId, initialRecord.id]
      );
      const details =
        typeof audit.rows[0].details === 'string'
          ? JSON.parse(audit.rows[0].details)
          : audit.rows[0].details;
      expect(details.previousPunctuality).toBe('UNDETERMINED');
      expect(details.newPunctuality).toBe('LATE');
      expect(details.newTimeSource).toBe('DECLARED');
    });

    it('declarePunctuality: ADMIN puede rectificar puntualidad a ON_TIME en sesión abierta', async () => {
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });
      expect(record.punctuality).toBe('UNDETERMINED');

      // Administrador declara puntualidad ON_TIME
      const updated = await classroomService.declarePunctuality(
        adminAccountId,
        schoolId,
        record.id,
        {
          punctuality: 'ON_TIME',
          reason: 'Acreditado ingreso a tiempo por dirección',
        }
      );

      expect(updated.punctuality).toBe('ON_TIME');
      expect(updated.timeSource).toBe('DECLARED');
    });
  });

  describe('TC-CLA-05-N: Fallos Obligatorios y Restricciones de Puntualidad', () => {
    it('ROLL_CALL sin declaración suficiente queda estrictamente UNDETERMINED (nunca infiere tardanza por reloj)', async () => {
      // Escaneo tardío a las 09:30 AM
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });

      // Confirmación sin declaredPunctuality
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });

      // Sin observación suficiente no debe asignar tarde ni puntual automáticamente
      expect(record.punctuality).toBe('UNDETERMINED');
      expect(record.timeSource).toBe('SERVER_OBSERVED');
    });

    it('rechaza declarar LATE sin motivo u observación obligatoria en confirmClass (ValidationError)', async () => {
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });

      await expect(
        classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
          previewId: preview.id,
          declaredPunctuality: 'LATE',
          // Sin observation ni motivo
        })
      ).rejects.toThrow(ValidationError);
    });

    it('rechaza declarar LATE sin motivo u observación obligatoria en declarePunctuality (ValidationError)', async () => {
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });

      await expect(
        classroomService.declarePunctuality(teacherRollCallAccountId, schoolId, record.id, {
          punctuality: 'LATE',
          observation: '   ', // Espacios en blanco no son motivo válido
        })
      ).rejects.toThrow(ValidationError);
    });

    it('rechaza modificar puntualidad si la sesión de aula se encuentra cerrada (ConflictError)', async () => {
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });

      // Cerrar forzosamente la sesión para simular fin de jornada
      await pool.query(`UPDATE app.class_sessions SET state = 'CLOSED' WHERE id = $1`, [sessionRollCallId]);

      await expect(
        classroomService.declarePunctuality(teacherRollCallAccountId, schoolId, record.id, {
          punctuality: 'ON_TIME',
          observation: 'Intento de rectificación posterior al cierre',
        })
      ).rejects.toThrow(ConflictError);
    });

    it('docente ajeno o no propietario no puede declarar ni modificar la puntualidad (ForbiddenError)', async () => {
      const preview = await classroomService.previewQr(teacherRollCallAccountId, schoolId, {
        scanContextId: scanContextRollCallId,
        token: token1,
      });
      const record = await classroomService.confirmClass(teacherRollCallAccountId, schoolId, {
        previewId: preview.id,
      });

      // Docente de la sección AT_ARRIVAL intenta modificar registro de la sección ROLL_CALL
      await expect(
        classroomService.declarePunctuality(teacherArrivalAccountId, schoolId, record.id, {
          punctuality: 'ON_TIME',
        })
      ).rejects.toThrow(ForbiddenError);

      // Docente ajeno a la institución
      await expect(
        classroomService.declarePunctuality(teacherForeignAccountId, schoolId, record.id, {
          punctuality: 'ON_TIME',
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it('rechaza declarar puntualidad sobre un resultado inexistente (NotFoundError)', async () => {
      await expect(
        classroomService.declarePunctuality(
          teacherRollCallAccountId,
          schoolId,
          '00000000-0000-4000-8000-000000000099',
          {
            punctuality: 'ON_TIME',
          }
        )
      ).rejects.toThrow(NotFoundError);
    });
  });
});
