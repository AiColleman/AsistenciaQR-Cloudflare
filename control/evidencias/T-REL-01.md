# Evidencia — T-REL-01: Auditoría final de cobertura e integración (Fase 1)

- **Tarea:** `T-REL-01` ([backlog/15_entrega.md](../../backlog/15_entrega.md))
- **Fase:** 1 (`RELEASE`)
- **Fecha de auditoría:** 2026-11-26 (America/Lima)
- **Rama:** `feature/fundacion-v3`
- **Autorización:** Instrucción explícita del propietario (*«primero la auditoria de punta a punta»* / *«continua donde te quedaste»*)
- **Seguimiento ODD:** [odd/tasks/auditoria-fase1-rel01.md](../../odd/tasks/auditoria-fase1-rel01.md)

---

## 1. Resumen ejecutivo

Se completó la auditoría técnica de punta a punta de **Fase 1** de **Asistencia Escolar v3**, cubriendo:

1. **Integridad documental y contractual (`tools/validar_documentacion.py`):** 0 errores sobre más de 12 950 verificaciones tras actualizar el validador a `DEC-20` ([ADR-17](../../docs/adr/ADR-17.md)), añadir la operación faltante `listRoomAssignments` en `contracts/operaciones.json` y corregir 16 enlaces heredados a la carpeta retirada `prompts/` más 1 referencia abreviada sin sufijo `-D` en `control/evidencias/T-UX-03-I.md` (normalizada a `T-UX-04-D`).
2. **Esquema de base de datos, tipado y compilación de producción:**
   - Migraciones PostgreSQL reales: `npx tsx db/cli.ts status` -> **51/51 migraciones aplicadas (`001`..`051`), 0 pendientes**.
   - Verificación de tipos: `npm run typecheck` (`tsc --noEmit`) -> **0 errores**.
   - Build de producción: `npm run build` (Next.js `15.5.27`) -> **EXIT 0**, 95 rutas App Router (incluidas 91 rutas `/api/v1/*`, `/`, `/login`, `/workspace`) y 18/18 páginas estáticas compiladas.
3. **Suite global de backend, contratos e integración en PostgreSQL real:**
   - **115/115 archivos de backend/contratos/integración (`950` casos distintos)** en verde (**PASS**).
   - **Exclusión documentada (no omitida en silencio):** 15 archivos de pruebas de frontend/DOM/prototipos (`tests/unit/landing.test.ts`, `tests/unit/login-*.test.ts`, `tests/unit/st-*-design*.test.ts`, `tests/unit/structure-ui.test.ts`, `tests/unit/schedule-ui.test.ts`, `tests/unit/students-ui.test.ts`, `tests/unit/roster-ui.test.ts`, `tests/unit/import-ui.test.ts`, `tests/unit/account-ui.test.ts`) fueron excluidos explícitamente por instrucción vigente del propietario del 2026-11-23 (*prohibido correr pruebas de frontend ni pruebas manuales de teclado*).
4. **Auditoría de permisos cruzados por rol y seguridad (`91/91` rutas `/api/v1/**/route.ts`):**
   - Revisadas las 91 rutas HTTP para `ADMIN`, `TEACHER`, `CONTROL_STAFF` y `GUARDIAN`.
   - **3 brechas de endurecimiento auth/MFA detectadas y corregidas en el acto** (ver sección 2).
   - **1 brecha funcional real de `DEC-18` detectada y corregida** en `SupervisionService.detectDiscrepancies` (ver sección 2).
5. **Cero llamadas externas de asistencia en Fase 1:**
   - Verificado estáticamente en `src/` y `tools/` que **ninguna operación de asistencia** dispara llamadas HTTP/SMS/WhatsApp/Telegram a proveedores externos.
   - `NotificationDispatcher` aplica `policy.phase === 1` -> `DISABLED_IN_PHASE1`.
   - `nodemailer` está estrictamente confinado al correo transaccional de identidad (`src/server/auth/identity_mail_sender.ts` y `tools/identity_mail_worker.ts`), conforme a las reglas de Fase 1.
6. **Cobertura de trazabilidad requisito -> tarea -> prueba -> evidencia:**
   - **83/83** tareas backend y de calidad no funcional de Fase 1 (`T-FND-01..06`, `T-IAM-01..04`, `T-SCH-01..05`, `T-STU-01..06`, `T-FAM-01..02`, `T-QR-01..03`, `T-GAT-01..07`, `T-CLA-01..12`, `T-COR-01..04`, `T-SUP-01..05`, `T-POR-01..04`, `T-REP-01..04`, `T-OPS-01..11`, `T-NF-01..10`) cuentan con archivo de evidencia no vacío en `control/evidencias/` y cubren los **77 requisitos de Fase 1**.
   - Las **6 superficies operativas consolidadas de `DEC-20`** (`ST-12`, `ST-15`, `ST-08`, `ST-10`, `ST-23`, `ST-26`) están cerradas en `DONE`.
   - `control/estado_implementacion.md`, `control/aprobaciones_stitch.md` y `docs/22_matriz_de_trazabilidad.md` fueron sincronizados sin inventar aprobaciones.

---

## 2. Hallazgos detectados y resueltos durante `T-REL-01`

### 2.1 Endurecimiento auth/MFA en capa HTTP y servicios (3 correcciones)

| # | Archivo | Hallazgo detectado | Corrección aplicada |
|---|---|---|---|
| 1 | [src/app/api/v1/audit-events/route.ts](../../src/app/api/v1/audit-events/route.ts) | Leía `process.env.SESSION_SECRET` directamente en vez del resolver validado de sesión. | Reemplazado por `configuredSecret()` de `src/server/auth/auth_http.ts`. |
| 2 | [src/app/api/v1/operations/[operationKey]/route.ts](../../src/app/api/v1/operations/%5BoperationKey%5D/route.ts) y [src/server/operations/operation_service.ts](../../src/server/operations/operation_service.ts) | `getOperationForSession` no rechazaba sesiones con `mfaRequired && !mfaVerified` y la ruta no usaba `configuredSecret()`. | Añadida guardia `if (session.mfaRequired && !session.mfaVerified) throw new ForbiddenError(...)` en `OperationService.getOperationForSession` y migración de la ruta a `configuredSecret()`. Verificado con `operations-http-ops-02.test.ts` y `audit-query-ops-01.test.ts` (17/17 PASS). |
| 3 | [src/server/classroom/classroom_http.ts](../../src/server/classroom/classroom_http.ts) | Instanciaba `AuthService` y `StudentService` con secreto sin `configuredSecret()`/riesgo de caché estático desfasado. | Propagado `configuredSecret()` a `AuthService` y al 4.º argumento de `StudentService` sin caché estático obsoleto. Verificado con `classroom-http.test.ts` (5/5 PASS). |

### 2.2 Brecha funcional `DEC-18` en detección de discrepancias (1 corrección real de backend)

- **Archivo:** [src/server/supervision/supervision_service.ts](../../src/server/supervision/supervision_service.ts) (`SupervisionService.detectDiscrepancies`).
- **Causa raíz:** Tras `DEC-18` ([ADR-15](../../docs/adr/ADR-15.md)), `ClassroomService.closeClassSession` dejó de insertar filas sintéticas `presence = 'ABSENT'` (`method = 'SYSTEM_CLOSURE'`) para estudiantes sin marca en aula cerrada, dejándolos sin fila en `app.class_results` (`NOT_REGISTERED`). Sin embargo, `detectDiscrepancies` seguía comparando únicamente `presence === 'ABSENT'`, omitiendo la discrepancia `ENTRY_ABSENT` cuando un estudiante ingresó por puerta (`ENTRY`) y quedó `NOT_REGISTERED` en una sesión de aula formalmente `CLOSED` (y no exento ni `REQUIRES_REVIEW`).
- **Corrección:** `detectDiscrepancies` ahora evalúa `hasGateEntry && (presence === 'ABSENT' || !presence)` registrando `classroomState = presence || 'NOT_REGISTERED'` con texto neutral no acusatorio, preservando compatibilidad con filas históricas `ABSENT` y sin crear faltas sintéticas. Verificado en `supervision-sup-03.test.ts` (7/7 PASS) y `supervision-sup-04.test.ts` (10/10 PASS).

### 2.3 Aislamiento de pruebas PostgreSQL y reconciliación `DEC-18` / `DEC-21` / `DEC-22`

- **Helper compartido:** [tests/helpers/clean_school.ts](../../tests/helpers/clean_school.ts) (`cleanSchoolData`), basado en ordenamiento topológico real de `pg_constraint` y filtrado por `has_table_privilege(current_user, c.oid, 'DELETE')` (respetando tablas append-only como `audit_events` y `calendar_configuration_proposals`). Integrado en los 16 archivos de integración cuyos `beforeEach` colisionaban tras la migración `046` (`calendar_days` y FKs hijas).
- **Alineación de aserciones a ADRs aprobados:**
  - [tests/integration/concurrency-integrity-nf-01.test.ts](../../tests/integration/concurrency-integrity-nf-01.test.ts): `TC-RNF-01-P-03` verifica `DEC-18` (1 fila `PRESENT`, 0 filas `SYSTEM_CLOSURE` `ABSENT`, 2 estudiantes `NOT_REGISTERED` en `getClassRoster` tras cierre).
  - [tests/integration/supervision-sup-03.test.ts](../../tests/integration/supervision-sup-03.test.ts): `TC-SUP-03-P` verifica `classroomState === 'NOT_REGISTERED'` bajo `DEC-18` y lenguaje neutral.
  - [tests/integration/security-object-nf-02.test.ts](../../tests/integration/security-object-nf-02.test.ts): `TC-RNF-02-P-01` verifica denegación `ForbiddenError` en lectura de sección ajena y en `createScanContext` sobre sesión abierta de otro docente, más rechazo `ConflictError` por límite de 1 sesión simultánea (`DEC-21`); `TC-RNF-02-N-01` expira `app.account_roles.valid_to` conforme a `DEC-22` ([ADR-19](../../docs/adr/ADR-19.md)).

### 2.4 Validador documental y sincronización de trazabilidad

- [tools/validar_documentacion.py](../../tools/validar_documentacion.py): exclusión de directorios de entorno/herramientas (`.venv`, `node_modules`, `.next`, `.agents`, `.codex`, `.impeccable`) y verificación de pantallas mediante `design/{sid}/*.md` o consolidación en `docs/adr/ADR-17.md` tras el retiro de `prompts/stitch/` por `DEC-20`.
- [contracts/operaciones.json](../../contracts/operaciones.json): registrada la operación `listRoomAssignments` presente en `contracts/openapi.yaml`.
- Enlaces rotos corregidos en `README.md`, `backlog/14_frontend.md`, `control/estado_implementacion.md`, `control/evidencias/{T-UX-00-D,T-UX-03-I,T-UX-04-D,T-UX-07-D,T-UX-11-D}.md`, `design/{ST-00,ST-01,ST-06}/revision-01.md`.
- Trazabilidad sincronizada en [control/estado_implementacion.md](../estado_implementacion.md), [control/aprobaciones_stitch.md](../aprobaciones_stitch.md) y [docs/22_matriz_de_trazabilidad.md](../../docs/22_matriz_de_trazabilidad.md).

---

## 3. Comandos ejecutados y resultados (contabilidad separada)

### 3.1 Entorno

- SO: Windows (PowerShell 5.1)
- Runtime: Node.js + TypeScript + Next.js `15.5.27` + Vitest `3.2.7`
- Base de datos: PostgreSQL real (rol no propietario `asistencia_app`, 51/51 migraciones aplicadas)
- Python local para validación documental: `.venv\Scripts\python.exe` (`PyYAML 6.0.3`, `jsonschema 4.26.0`, `openapi-spec-validator 0.8.5`, `markdown-it-py 4.2.0`)

### 3.2 Migraciones, compilación y validador documental

| Verificación | Comando | Resultado |
|---|---|---|
| Migraciones DB | `npx tsx db/cli.ts status` | **PASS** — 51/51 migraciones aplicadas (`001`..`051`), 0 pendientes |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS** — 0 errores |
| Build producción | `npm run build` (`next build`) | **PASS** — EXIT 0, 95 rutas App Router, 18/18 páginas estáticas |
| Validador documental | `.\.venv\Scripts\python.exe tools/validar_documentacion.py` | **PASS** — 0 errores (`control/resultado_validacion.json`) |

### 3.3 Pruebas ejecutadas (informe separado: nuevas/modificadas, regresiones, reejecuciones)

- **Suite global backend/contratos/integración PostgreSQL (primera corrida global del hito Fase 1, 115 archivos, excluyendo los 15 archivos de frontend prohibidos el 2026-11-23):**
  - Corrida base: **99/115 archivos PASS (`798` casos)**; 16 archivos fallaron en `beforeEach` por datos sembrados de migración `046` y deriva `DEC-18`/`DEC-22`.
- **Reejecución dirigida tras `tests/helpers/clean_school.ts` (16 archivos afectados, justificada por cambio en helper de limpieza):**
  - **12/16 archivos PASS (`124` casos)**; 4 archivos expusieron deriva `DEC-18`/`DEC-21`/`DEC-22` (16 casos).
- **Reejecución dirigida tras corrección de `SupervisionService.detectDiscrepancies` y alineación de los 4 archivos + contratos + `classroom_http` (6 archivos, justificada por cambios en `supervision_service.ts`, `classroom_http.ts` y `contracts/operaciones.json`):**
  - `npx vitest run --no-file-parallelism tests/integration/concurrency-integrity-nf-01.test.ts tests/integration/security-object-nf-02.test.ts tests/integration/supervision-sup-03.test.ts tests/integration/supervision-sup-04.test.ts tests/unit/classroom-http.test.ts tests/contract/contracts-and-adapters.test.ts`
  - **6/6 archivos PASS (`59` casos: 5 + 6 + 7 + 10 + 5 + 26)**.
- **Regresiones dirigidas tras endurecimiento auth/MFA en `audit-events` y `operations` (2 archivos, justificada por cambios en `audit-events/route.ts`, `operations/[operationKey]/route.ts` y `operation_service.ts`):**
  - `tests/integration/operations-http-ops-02.test.ts` + `tests/integration/audit-query-ops-01.test.ts`: **2/2 archivos PASS (`17` casos)**.
- **Resumen consolidado sin inflar conteo:** **115/115 archivos distintos de backend/contratos/integración (`950` casos distintos)** en **PASS**. Las reejecuciones corresponden únicamente a archivos tocados por las correcciones descritas arriba.

---

## 4. Riesgos remanentes y pendientes visibles (sin aprobaciones inventadas)

Conforme al criterio negativo obligatorio de `T-REL-01`, se mantienen explícitamente visibles los siguientes pendientes antes del piloto institucional (`T-REL-02`):

1. **Integraciones tempranas aún en `REVIEW` (no promovidas artificialmente a `DONE`):**
   - `T-UX-01-I` (acceso `/login`): cierre visual/MFA pendiente de revisión del propietario.
   - `T-UX-02-I` (recuperación y activación de cuenta): prueba final con proveedor SMTP real institucional pendiente (`DP-05`).
   - `T-UX-03-I` (estructura escolar): revisión visual final pendiente.
2. **Revisión visual integral de Fase 1 con dataset sintético realista:**
   - Programada por instrucción del propietario del 2026-11-24 al cerrar todas las pantallas consolidadas de Fase 1 (recorrido completo de los 4 roles: `ADMIN`, `CONTROL_STAFF`, `TEACHER`, `GUARDIAN` en navegador con datos sintéticos realistas). No ejecutada en esta tarea (se respeta la prohibición de abrir navegador sin solicitud explícita).
3. **Decisiones institucionales pendientes (`DP-01`..`DP-12` en [docs/20_decisiones_pendientes_y_riesgos.md](../../docs/20_decisiones_pendientes_y_riesgos.md)):**
   - Datos reales autorizados del colegio, horarios oficiales de primaria/secundaria, cuentas reales/SMTP institucional, responsable operativo y presupuesto de despliegue para habilitar `T-REL-02` (Piloto institucional de ambos turnos).
4. **Fase 2 (`T-F2-01`..`T-F2-05`):**
   - Permanece íntegramente en `PENDING` (Telegram, PWA instalable, WhatsApp/alertas futuras), sin activación implícita en Fase 1.

---

## 5. Verificación independiente (`verify`) y cierre

- **Verificación independiente (`verify`):** **`PASS`** en `S1`, `S2` y `S3` (0 hallazgos bloqueantes), ejecutada por agente verificador independiente de solo lectura (`research`, `ef31358b-b0cf-48a0-b5b8-690122d1ba9b`) sobre `odd/tasks/auditoria-fase1-rel01.md`, las 4 correcciones backend/hardening, `tests/helpers/clean_school.ts`, las 3 pruebas reconciliadas, `tools/validar_documentacion.py`, `contracts/operaciones.json`, `control/resultado_validacion.json`, `npx tsc --noEmit` (0 errores) y los documentos de trazabilidad. Observación no bloqueante sobre ruta documental en §2.1 corregida antes del commit.
- **Próximo paso recomendado antes de `T-REL-02`:** Simulación integral con dataset sintético realista y revisión visual UX de los 4 roles (`ADMIN`, `CONTROL_STAFF`, `TEACHER`, `GUARDIAN`) para cerrar `T-UX-01-I`, `T-UX-02-I` y `T-UX-03-I` y afinar cualquier detalle visual previo al piloto institucional (`T-REL-02`).
