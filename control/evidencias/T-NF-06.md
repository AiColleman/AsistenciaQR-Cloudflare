# Evidencia de Implementación: T-NF-06 (RNF-06)

## Datos de la Tarea
- **ID:** T-NF-06
- **Requisito:** RNF-06 (Privacidad y minimización)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `redactPiiAndSecrets`, `assertPayloadSanitized`, `generateSecureMediaUrl`, `validateQrSubmission`, `assertCrossTenantReportAccess`, `assertGuardianStudentAccess`, `buildPrivacyMinimizationReport`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/minimization.ts` (`SanitizedLogEntrySchema`, `SecureMediaUrlRequestSchema`, `SecureMediaUrlResultSchema`, `QrTokenSubmissionCheckSchema`, `PrivacyMinimizationReportSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de contratos de minimización y desensibilización)
- **Módulos y Entidades:**
  - `src/server/operations/privacy_minimization_service.ts` (servicio de redacción de secretos y PII de menores, validación de transmisión de tokens QR exclusivamente por POST, URLs firmadas con TTL corto para medios privados y aislamiento estricto contra IDOR y accesos cross-tenant)
  - `tests/integration/privacy-minimization-nf-06.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`, `app.students`, `app.guardians`, `app.guardian_student_links`
- **Commit de código:** `dcd19eb`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 30 pruebas (5 de T-NF-01, 6 de T-NF-02, 6 de T-NF-03, 6 de T-NF-04, 7 de T-NF-05)
- **Pruebas implementadas en esta tarea:** 8 pruebas (4 positivas `TC-RNF-06-P`, 4 negativas de fallo obligatorio `TC-RNF-06-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-06:** 38 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (8/8 passing en 2.11s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Redacción estricta de PII y secretos en eventos y logs (TC-RNF-06-P-01):**
   - Redacción profunda y recursiva de campos sensibles:
     - Nombres y apellidos de menores (`given_names`, `family_names`, `student_name`).
     - Números de documento de identidad (`document_number`, `dni`).
     - Secretos, contraseñas, tokens JWT (`password`, `jwt_token`, `auth_token`).
     - Cargas binarias y fotografías crudas (`raw_bytes`, `image_data`).
   - Verificación automatizada con `assertPayloadSanitized`, certificando 0 fugas de datos de menores hacia logs, prompts o eventos outbox.

2. **Acceso a fotografías y artefactos mediante URLs privadas y firmadas (TC-RNF-06-P-02):**
   - Las fotos y credenciales QR de los menores nunca residen en almacenamiento público ni se sirven mediante URLs estáticas.
   - Generación de URLs firmadas criptográficamente con HMAC-SHA256 y expiración corta (TTL ≤ 300 s), requiriendo revalidación de autorización para cada lectura.

3. **Restricción de tokens QR exclusivamente a POST HTTPS en el cuerpo (TC-RNF-06-P-03):**
   - Conforme a docs/14 §3: *«Tokens solo en POST HTTPS; no en URL, analytics, localStorage o logs»*.
   - Validación estricta de que la petición sea `POST` y que el token resida en el cuerpo JSON cifrado, sin aparecer jamás en el path ni en query parameters.

4. **Acceso legítimo de apoderados y reporte de minimización (TC-RNF-06-P-04):**
   - Verificación de que apoderados autenticados con vínculo activo en `app.guardian_student_links` acceden sin contratiempos a los registros de su propio hijo.
   - Generación de reporte consolidado institucional de cumplimiento RNF-06.

5. **Invariante Negativo Obligatorio: Rechazo de fotografías públicas (TC-RNF-06-N-01):**
   - Intento de generar o publicar URLs públicas (`isPublic: true`) para fotos de alumnos es bloqueado de inmediato con [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts) explícito.

6. **Invariante Negativo Obligatorio: Rechazo de tokens QR en GET o URLs (TC-RNF-06-N-02):**
   - Transmisión por método HTTP `GET` o exposición del token en la URL (path o query string) es interceptada y rechazada con `ValidationError`.

7. **Invariante Negativo Obligatorio: Aislamiento cross-tenant de reportes (TC-RNF-06-N-03):**
   - Intentos de acceder a reportes o datos pertenecientes a una institución escolar distinta son rechazados categóricamente con [ForbiddenError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts).

8. **Invariante Negativo Obligatorio: Prevención de IDOR entre apoderados (TC-RNF-06-N-04):**
   - Intentos de un apoderado de consultar o acceder al expediente de un menor con el cual no posee un vínculo familiar activo verificado son denegados con `ForbiddenError`.
