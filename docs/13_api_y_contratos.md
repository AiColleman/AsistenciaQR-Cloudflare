# 13. API y contratos verificables

## 1. Contrato canónico

[contracts/openapi.yaml](../contracts/openapi.yaml) contiene operaciones, modelos y errores de fase 1. [Catálogo legible](../contracts/01_catalogo_api.md) relaciona operación, permiso y requisito. No existe API de envío de notificaciones de asistencia en fase 1. Cambiar contratos requiere actualizar consumidores, pruebas y trazabilidad en la misma tarea.

Base `/api/v1`, JSON UTF-8. UUID identifica pero no autoriza. Actor/colegio/permisos se derivan de sesión validada, nunca del cuerpo. Rechazar campos inesperados en mutaciones sensibles. Fechas ISO, instantes UTC, mensajes españoles seguros. Listas por cursor, máximo 100 elementos; filtros y rangos validados en servidor.

## 2. Sesión y seguridad

Cookie de sesión HttpOnly, Secure y SameSite apropiado; protección CSRF/Origin en escrituras. Adaptador de identidad valida sesión vigente, no solo decodifica JWT. Login/recuperación/MFA según proveedor con contratos propios de la aplicación. Revalidar epoch/rol en operaciones críticas. Los endpoints internos de jobs usan identidad de servicio, nunca cookie de apoderado.

## 3. Idempotencia

Toda escritura de negocio usa `Idempotency-Key` UUID. La clave está ligada a actor y operationId; guardar hash canónico del cuerpo y parámetros relevantes. Misma clave/cuerpo devuelve resultado guardado; clave distinta que viola unicidad devuelve conflicto de negocio; misma clave con otro cuerpo devuelve 409 IDEMPOTENCY_MISMATCH. Solicitud aún procesándose devuelve 409 OPERATION_IN_PROGRESS con retryAfter; no ejecutar duplicado.

Consulta por clave que el cliente conoce ANTES de enviar: `GET /operations/{operationKey}?operationName=...`. No depender de un operationId recibido solo en una respuesta que podría perderse. Resultado PENDING/SUCCEEDED/FAILED y recurso autorizado; 404 no autoriza a inventar éxito. Conservar claves críticas al menos 7 días (DT); las restricciones de negocio duran más. Respuesta almacenada no contiene token QR ni URLs firmadas; esos recursos se vuelven a autorizar cuando haga falta.

## 4. Concurrencia optimista

`expectedVersion` requerido en edición, cierre, transferencia, decisiones y reapertura. 409 VERSION_CONFLICT devuelve versión actual solo si actor puede ver objeto. El cliente refresca y pide revisión cuando cambió el contenido; no reintenta la intención de corrección a ciegas.

## 5. Error común

`{error:{code,message,correlationId,retryable,details}}`. details solo errores seguros de campos, jamás SQL/JWT/token/datos de otro estudiante. 401 sesión inválida, 403 acción prohibida, 404 objeto no visible, 409 conflicto, 410 preview expirado, 422 validación, 429 límite, 503 dependencia no disponible.

Códigos mínimos: QR_INVALID, QR_REVOKED, PREVIEW_EXPIRED, WRONG_SECTION, WRONG_SHIFT, ALREADY_REGISTERED, SESSION_CLOSED, SESSION_NOT_OPEN, OWNER_CHANGED, CLOSE_PREVIEW_STALE, PENDING_SCAN_PREVIEW, REVIEW_REQUIRED, NON_SCHOOL_DAY, LINK_REVOKED, VERSION_CONFLICT, IDEMPOTENCY_MISMATCH, OPERATION_IN_PROGRESS.

## 6. Operaciones sensibles

Preview no registra; confirmación no acepta una clasificación arbitraria en AT_ARRIVAL. En ROLL_CALL recibe puntualidad declarada/observación bajo permiso y modo fijado. Cancelar preview no invalida asistencia ya comprometida. Cierre necesita closePreviewId y versión; no acepta desde UI una lista libre de ausentes. Solicitud de corrección expresa intención; solo endpoint de decisión autorizado cambia resultado.

En `/corrections`, GUARDIAN solo puede solicitar JUSTIFICATION para su estudiante vinculado y enviar `requestedChange: {}`. No puede proponer cambios de presencia, puntualidad, identidad o padrón mediante campos adicionales. El servidor valida permisos y campos por tipo; tutor solo decide CLASS de su sección, nunca GATE. `AttendanceRecord.state = PENDING_REVIEW` es un estado derivado de consulta: persistencia mantiene presencia y calidad por separado.

Calendario: altas/revocaciones directas solo sobre futuro sin controles creados. Un cambio con impacto usa preview con versión global, lista de jornadas/sesiones afectadas y confirmación administrativa. Mientras el job de reconciliación actúa, esos ámbitos muestran revisión y bloquean escrituras ordinarias; no presentan contadores parciales como definitivos. Reintentar el job conserva trazabilidad y no borra observaciones. CREATE exige `change`; REVOKE exige `overrideId`. Confirmación no puede cambiar la intención del preview.

Reportes/exportaciones y lecturas de fotos aplican mismo control por objeto que asistencia. Archivo privado: backend autoriza y emite URL firmada de vida corta; el acceso queda limitado por esa vigencia. Para revocación instantánea estricta usar proxy autenticado, no prometer revocar una URL ya firmada antes de vencer.
