# Evidencia de Implementación: T-NF-02 (RNF-02)

## Datos de la Tarea
- **ID:** T-NF-02
- **Requisito:** RNF-02 (Seguridad por objeto)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `getClassSession`, `getClassRoster`, `startClassSession`, `getFamilyToday`, `getFamilyHistory`, `decideCorrection`, `createScanContext`, `listClassSessions`, `login`
- **Módulos y Entidades:**
  - `tests/integration/security-object-nf-02.test.ts` (suite de verificación TDD de seguridad por objeto, IDOR y matriz en PostgreSQL 18.6 real)
  - `app.section_staff_assignments` (asignaciones de personal docente y tutorías por sección y vigencia)
  - `app.guardian_student_links` (vínculos familiares apoderado-estudiante con validación de estado activo y vigencia)
  - `app.accounts` / `app.account_roles` (roles canónicos segregados `ADMIN`, `TEACHER`, `CONTROL_STAFF`, `GUARDIAN`)
  - `app.corrections` (resolución de correcciones de aula exclusivas del tutor titular y correcciones de puerta exclusivas de ADMIN)
- **Commit:** `7a5fada`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 5 pruebas (T-NF-01)
- **Pruebas implementadas en esta tarea:** 6 pruebas (4 positivas `TC-RNF-02-P`, 2 negativas de fallo obligatorio `TC-RNF-02-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-02:** 11 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (6/6 passing en 7.85s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Docente opera exclusivamente su sección asignada y ajena es denegada (TC-RNF-02-P-01):**
   - Docente A tiene asignación activa como Tutor de la Sección A:
     - `getClassSession`, `getClassRoster` y `startClassSession` autorizados para la Sección A.
   - Docente A intenta consultar o iniciar la Sección B (donde no tiene asignación):
     - Rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) (`'Acción restringida: el docente no tiene autorización para acceder a esta sesión de aula'` / `'Acción restringida: el docente no tiene asignación vigente para operar esta sección'`).

2. **Apoderado consulta exclusivamente a su hijo vinculado y ajeno es denegado (TC-RNF-02-P-02 / IDOR guard):**
   - Apoderado 1 tiene vínculo familiar activo con Mateo (studentA):
     - `getFamilyToday` autorizado para Mateo.
   - Apoderado 1 intenta consultar a Camila (studentB, hija de Apoderado 2) bajo el mismo endpoint modificando el ID en la petición:
     - Rechazado inmediatamente con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) (`'Acceso denegado: no cuenta con un vínculo familiar activo y vigente con el estudiante solicitado'`).
   - Apoderado 1 intenta consultar el historial de Camila en `getFamilyHistory`:
     - Rechazado inmediatamente con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

3. **Tutor de sección decide correcciones de su aula pero no ajenas ni de puerta (TC-RNF-02-P-03):**
   - Docente A (tutor de Sección A) decide corrección de un estudiante de Sección A:
     - Operación `decideCorrection` autorizada y resuelta en `APPROVED`.
   - Docente A intenta resolver una solicitud de corrección de Sección B:
     - Rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) (`'Acción restringida: solo el tutor vigente de la sección o un administrador puede decidir correcciones de aula'`).
   - Docente A (tutor) intenta resolver o corregir un registro de puerta (`GATE`):
     - Rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) (`'Acción restringida: solo un administrador vigente de la institución puede decidir correcciones en el contexto de puerta'`).

4. **Operador de puerta opera puerta pero no aula ni administración (TC-RNF-02-P-04):**
   - Operador de puerta (`CONTROL_STAFF`) abre contexto en punto asignado: autorizado.
   - Operador de puerta intenta iniciar o listar sesiones de aula:
     - Rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

5. **Vigencias temporales, revocación y cuentas suspendidas (TC-RNF-02-N-01):**
   - Docente con asignación cuya fecha de vigencia ya venció (`valid_to = '2026-03-01'`, evaluado en `'2026-03-02'`): rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) de inmediato.
   - Apoderado cuyo vínculo familiar fue revocado (`status = 'REVOKED'`): rechazado con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) de inmediato.
   - Cuenta desactivada por administración (`active = false`): rechazada de inmediato con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

6. **No filtrado de secretos y segregación estricta de base de datos (TC-RNF-02-N-02):**
   - En la autenticación y sesiones (`authService.login`), el objeto devuelto `sessionView` nunca contiene `password_hash`, tokens de BD ni información sensible.
   - El rol de aplicación en PostgreSQL (`asistencia_app`) no cuenta con privilegios DDL destructivos (`DROP TABLE`) y es bloqueado por el motor relacional.

## Trazabilidad y Archivos
- `tests/integration/security-object-nf-02.test.ts`
- `src/server/auth/auth_service.ts`
- `src/server/classroom/classroom_service.ts`
- `src/server/families/family_portal_service.ts`
- `src/server/corrections/correction_service.ts`
- `src/server/gate/gate_service.ts`
- `control/estado_implementacion.md`
- `odd/tasks/calidad-no-funcionales-v3.md`

## Próxima Tarea Elegible
- `T-NF-03` — Rendimiento y capacidad (`RNF-03`): Medir perfil de 800 alumnos con docentes y familias concurrentes (p95/p99, errores, pool y condiciones en PostgreSQL real).
