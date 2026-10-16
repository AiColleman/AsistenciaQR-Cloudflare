# Evidencia de Implementación: T-OPS-11 (RF-OPS-11)

## Datos de la Tarea
- **ID:** T-OPS-11
- **Requisito:** RF-OPS-11 (Manuales, capacitación y transferencia)
- **Operaciones:** `getRoleGuides`, `getRunbooks`, `verifyPilotWalkthroughs`, `executeHandoverDelivery`, `listHandoverDeliveries`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/handover.ts` (`RoleTypeSchema`, `RoleGuideSchema`, `RoleGuideCatalogSchema`, `RunbookIncidentCodeSchema`, `InstitutionalRunbookSchema`, `RunbookCatalogSchema`, `PilotWalkthroughCheckInputSchema`, `PilotWalkthroughResultSchema`, `SupportLeadSchema`, `DataProtectionOfficerSchema`, `InfrastructureProvidersSchema`, `HandoverDeliveryInputSchema`, `HandoverDeliveryRecordSchema`)
- **Módulos:**
  - `db/migrations/042_handover_deliveries_schema.sql` (migración de tabla `app.handover_deliveries` con constraints de responsables nominales, RLS, permisos e índices)
  - `db/migrations/042_handover_deliveries_schema.down.sql` (rollback de migración 042)
  - `src/server/contracts/dtos/handover.ts` (contratos formales de guías por rol, runbooks institucionales, verificación de piloto y acta de entrega)
  - `src/server/contracts/dtos/index.ts` (re-exportación de DTOs de transferencia y entrega)
  - `src/server/operations/handover_service.ts` (servicio de catálogos institucionales, validación de recorridos de piloto y ejecución auditada de actas de entrega)
  - `tests/integration/handover-ops-11.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `4179026`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 92 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`, 12 de `T-OPS-06`, 10 de `T-OPS-07`, 7 de `T-OPS-08`, 10 de `T-OPS-09`, 10 de `T-OPS-10`)
- **Pruebas implementadas en esta tarea:** 12 pruebas (4 positivas `TC-OPS-11-P`, 8 negativas y de seguridad `TC-OPS-11-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-11 (Cierre del Bloque):** 104 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (12/12 passing en 1.66s)

## Comportamiento Implementado
1. **Catálogo Institucional de Guías por Rol (TC-OPS-11-P-01):**
   - Especificaciones detalladas para los 4 roles del sistema: `GATE_OPERATOR`, `TEACHER`, `GUARDIAN`, `ADMIN`.
   - Cada guía documenta: título, resumen operativo, prerrequisitos del usuario, pasos secuenciales del recorrido (walkthroughSteps), procedimientos de contingencia sin conexión y reglas estrictas de seguridad y privacidad.
   - **Regla de privacidad crítica obligatoria:** Prohibición expresa de capturar, publicar o almacenar PII de menores de edad en fotografías o galerías privadas.
   - **Reglas de contingencia institucional:** En puerta, no acumular colas locales sin confirmar («No confirmado» inmediato y uso de planilla en papel); en aula, prohibición estricta de que un job automático marque faltas por interrupción o abandono de sesión.

2. **Catálogo Institucional de Runbooks de Contingencia (TC-OPS-11-P-02):**
   - Cobertura completa de los 8 incidentes estándar definidos en `docs/18 §5`:
     1. `INTERNET_OUTAGE`: Corte de conectividad en puerta o aula.
     2. `DATABASE_UNAVAILABLE`: Inaccesibilidad de la base de datos relacional.
     3. `TEACHER_SESSION_ABANDONED`: Abandono de sesión docente sin cierre.
     4. `QR_LOST`: Extravío o sustracción de credencial QR escolar.
     5. `ACCOUNT_COMPROMISED`: Compromiso de cuenta o credencial de usuario.
     6. `GATE_CLOSURE_DELAYED`: Bloqueo o retraso en el cierre de puerta por turno.
     7. `FAULTY_DEPLOYMENT`: Despliegue defectuoso o inconsistencia de versión.
     8. `QUOTA_EXHAUSTED`: Agotamiento de cuota de almacenamiento de DB u objetos.
   - Cada runbook detalla respuesta inicial inmediata, recuperación verificable y rol responsable.

3. **Verificación de Recorridos de Piloto (TC-OPS-11-P-03):**
   - **Criterio de aceptación positivo obligatorio:** «Operadores/tutores/familias completan recorridos del piloto».
   - Inspección en base de datos real del cumplimiento de recorridos de prueba:
     - Operador de puerta: verificación de registros de ingreso confirmados en punto asignado (`app.gate_entries`).
     - Docente de aula: verificación de sesiones diarias gestionadas para la sección anual (`app.class_sessions`).
     - Familia / Apoderado: verificación de vínculo verificado y activo con el estudiante (`app.guardian_student_links`).
   - Retorna resumen consolidado con detalle nominal de cumplimiento por rol.

4. **Acta Formal de Entrega y Transferencia Institucional (TC-OPS-11-P-04):**
   - Asiento formal y persistencia inmutable en `app.handover_deliveries`:
     - Identificación nominal del Responsable de Soporte Técnico Institucional (`supportLead`: nombre, cargo, correo institucional, teléfono).
     - Identificación nominal del Responsable de Protección de Datos Personales (`dataProtectionOfficer`: nombre, cargo, correo institucional, resolución/acreditación).
     - Confirmación de repositorio institucional y proveedores de infraestructura acordados (`repositoryUrl`, `infrastructureProviders`).
     - Declaración explícita de no dependencia de cuentas personales de estudiantes o terceros (`noPersonalAccountDependencyConfirmed: true`).
     - Vinculación al ensayo de recuperación probado exitoso (`verifiedRestoreRehearsalId`).
     - Registro de aprobación formal de guías por rol y de los 8 runbooks institucionales.
   - Registro inmutable en auditoría (`app.audit_events`) con acción `HANDOVER_DELIVERY_EXECUTED`.

5. **Guardias e Invariantes Negativos Obligatorios (TC-OPS-11-N-01 a N-08):**
   - **Criterio de aceptación negativo obligatorio:** «No declarar entrega si faltan responsable de soporte y recuperación probada».
   - Rechazo estricto (`ValidationError`) si falta o está incompleto el responsable de soporte institucional.
   - Rechazo estricto (`ValidationError`) si falta o está incompleto el oficial de protección de datos (DPO).
   - Rechazo estricto (`ValidationError`) si no se suministra un ensayo de recuperación probado existente para la institución.
   - Rechazo estricto (`ValidationError`) si el ensayo de recuperación tiene estado diferente a `COMPLETED` o `VERIFIED` (ej. estado `FAILED`).
   - Rechazo estricto si el sistema depende de cuentas personales del desarrollador o de alumnos (`noPersonalAccountDependencyConfirmed: false`).
   - Rechazo estricto si se omite la aprobación de cualquiera de las guías de rol requeridas (`GATE_OPERATOR`, `TEACHER`, `GUARDIAN`).
   - Rechazo estricto si se omite la aprobación de cualquiera de los 8 runbooks institucionales requeridos.
   - Control de acceso por objeto (`ForbiddenError`): Prohibición de que docentes, apoderados o personal no administrativo gestionen o consulten actas de entrega institucional.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/handover-ops-11.test.ts`
- **Resultados:** 12 tests ejecutados, 12 exitosos (100% GREEN) en 1.66s sobre PostgreSQL 18.6 real:
  - `TC-OPS-11-P-01`: Proporciona guías completas para OPERADOR, DOCENTE, APODERADO y ADMIN con reglas de privacidad sin PII.
  - `TC-OPS-11-P-02`: Proporciona los 8 runbooks institucionales requeridos por docs/18 §5.
  - `TC-OPS-11-P-03`: Valida exitosamente que operadores, tutores y familias completaron sus recorridos del piloto.
  - `TC-OPS-11-P-04`: Asienta el acta formal de entrega con responsables nominales, recuperación probada y runbooks aprobados.
  - `TC-OPS-11-N-01`: Rechaza declarar entrega si falta el responsable nominal de soporte institucional.
  - `TC-OPS-11-N-02`: Rechaza declarar entrega si falta el responsable nominal de protección de datos (DPO).
  - `TC-OPS-11-N-03`: Rechaza declarar entrega si falta o es inexistente el ensayo de recuperación probado.
  - `TC-OPS-11-N-04`: Rechaza declarar entrega si el ensayo de recuperación tiene estado FAILED.
  - `TC-OPS-11-N-05`: Rechaza declarar entrega si el sistema depende de cuentas personales del desarrollador o terceros.
  - `TC-OPS-11-N-06`: Rechaza declarar entrega si faltan guías por rol requeridas (e.g. omite GUARDIAN).
  - `TC-OPS-11-N-07`: Rechaza declarar entrega si faltan runbooks institucionales requeridos.
  - `TC-OPS-11-N-08`: Rechaza la ejecución o consulta de actas de entrega a usuarios sin rol ADMIN o SERVICE.

## Trazabilidad y Cierre del Bloque 12
- Requisito cubierto: `RF-OPS-11` (docs/04 §797-808, docs/18 §5-§6, docs/19, backlog/12_operacion.md).
- Casos de prueba QA cubiertos: `TC-OPS-11-P` y `TC-OPS-11-N` (qa/01_catalogo_casos.md §1325-1344).
- Con el cierre de `T-OPS-11`, las 11 tareas del **Bloque 12 — Operación y Seguridad v3** (`T-OPS-01` a `T-OPS-11`) quedan completadas al 100% con 104 pruebas continuas pasando.
