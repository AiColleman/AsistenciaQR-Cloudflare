# T-OPS-01 — Auditoría de negocio y seguridad

Estado: DONE. Fecha: 2026-10-14. Alcance exclusivo: RF-OPS-01; no se inicia otra tarea.

## Intención y fuentes

Completar `listAudit` según OpenAPI, con sesión vigente, MFA y rol ADMIN del colegio; conservar auditoría anexable y sanear datos sensibles también en inserciones SQL directas.
Fuentes: backlog/12_operacion.md, docs/03, docs/12–14, RF-OPS-01 y TC-OPS-01-P/N.

La autorización se limita al colegio comprobado. No se deduce pertenencia histórica a partir de roles actuales ni se concede visibilidad global a eventos con `school_id NULL`. Las filas históricas se conservan sin reescribir identificadores.

## Comportamiento entregado

- Consulta con filtros y paginación estable; respuesta exacta del contrato.
- Sesión/MFA/rol/vigencia y aislamiento entre colegios.
- INSERT saneado, UPDATE/DELETE denegados y rollback sin evento parcial, con PostgreSQL real y fixtures sintéticos.
- Compatibilidad del helper transaccional y de los servicios existentes.
- Pruebas focalizadas, suite completa, tipos y verificación independiente de seguridad.

`AuditService.listAudit` valida sesión real, MFA y ADMIN vigente del colegio; devuelve los siete campos de `AuditEventPage`, sin detalles internos. Admite filtros de fechas inclusivas, objeto y límite 1–100; la paginación conserva microsegundos y vincula el cursor al colegio y los filtros. Fechas/IDs/cursores inválidos producen 422; sesión inválida/revocada, 401; permiso/MFA insuficiente, 403; almacenamiento o evidencia incompatible, 503 sin información SQL.

La migración 029 añade saneamiento recursivo antes de cada INSERT, también en SQL directo; conserva hashes SHA-256 y referencias inocuas. La lectura sanea texto histórico sin modificarlo. Los permisos de la cuenta app siguen limitados a SELECT/INSERT. El rollback de la migración se demuestra únicamente dentro de un esquema sintético aislado con rollback transaccional final.

## Evidencia observada

- Baseline: `tsc --noEmit --incremental false` terminó con código 0 antes de cambios.
- RED real: `vitest run tests/integration/audit-ops-01.test.ts`: 2 fallos y 1 prueba pasando; se reprodujo almacenamiento crudo de QR/JWT y secretos del helper. El intento inicial bajo sandbox no pudo conectar a PostgreSQL (`EACCES`), sin ejecutarse casos.
- La revisión automática rechazó una prueba inicial que intentaba TRUNCATE/desactivar el trigger. Antes de reintentar se sustituyó por consultas de privilegios sin esas operaciones; UPDATE/DELETE se prueban solo contra filas nuevas sintéticas.
- `npm run db:migrate`: aplicó `029_audit_protection`, código 0, sin reescribir filas existentes.
- GREEN final: `vitest run tests/integration/audit-ops-01.test.ts tests/integration/audit-query-ops-01.test.ts --reporter=dot`: **12/12 pruebas**, 2 archivos, código 0.
- Regresión final: `vitest run --reporter=dot`: **301/301 pruebas**, **36/36 archivos**, código 0. Vitest 3.2.7; PostgreSQL local real; todos los nuevos fixtures son sintéticos y tienen UUID propios.
- Tipos: `tsc --noEmit --incremental false`, código 0 después de los cambios.
- Verificación independiente: PASS sin bloqueos reproducidos desde copia aislada; 11 pruebas focalizadas y 2 probes adicionales pasando. Probes: saneamiento/metadata, estado persistido idéntico tras rechazo y rollback, migración up/down en esquema aislado. El padre repitió los 2 probes con resultado 2/2. Se incorporaron sus invariantes como regresión y se reforzó una aserción de rollback que usaba una acción saneada.
- RDD: `gentle-ai review mode status`, consulta exitosa: desactivado por preferencia global. No se inició revisión nativa ni se cambió esa preferencia.

## Archivos y límite de reversión

- `src/server/audit/audit_service.ts` y `src/server/contracts/dtos/audit.ts`: consulta y DTOs; exportación en `dtos/index.ts`.
- `db/migrations/029_audit_protection.sql` y `.down.sql`: protección de nuevas inserciones e índices; la reversión no reconstruye valores que hayan sido saneados.
- `tests/integration/audit-ops-01.test.ts` y `audit-query-ops-01.test.ts`: comportamiento y regresión.
- `docs/13_api_y_contratos.md`, esta evidencia y `control/estado_implementacion.md`: trazabilidad.

Unidad de commit: `feat(audit): implement school-scoped business and security audit`. La identidad se obtiene del historial Git de esta evidencia; el reporte de cierre la indica explícitamente. Quitar el servicio/DTO y revertir 029 elimina esta capacidad sin retirar otras tareas; requiere autorización operacional para cualquier reversión fuera de pruebas aisladas.

## Aprobaciones y límites

- Autorización del propietario: avanzar únicamente T-OPS-01, tarea por tarea. No requiere aprobación visual: es trabajo backend; no hay cambio de UI ni uso de Stitch.
- No se implementa un adaptador HTTP nuevo: la operación se verifica en el servicio, como los casos de uso existentes. Al integrar HTTP aplica `private, no-store` (docs/14).
- Los eventos históricos sin colegio no se asignan ni se exponen por pertenencia actual. Una fila incompatible con el DTO falla de forma explícita; no se omite ni se inventa una identidad.
- El saneamiento reconoce claves y formatos documentados; los productores siguen obligados a no incluir secretos en metadata arbitraria. No es una clasificación semántica universal de contenido.
- Riesgo: ítem 2 (autorización y saneamiento de auditoría compartida). Verificación independiente aplicada. No hay despliegue, datos reales ni publicación.

## Continuación

T-OPS-01 cerrada. Próximo ID backend elegible: T-OPS-02, que permanece PENDING y no fue iniciado. El trabajo de aula continúa después de cerrar también su dependencia T-OPS-03.
