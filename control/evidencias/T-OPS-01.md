# T-OPS-01 — Auditoría de negocio y seguridad

Estado: DONE (cierre corregido). Fecha: 2026-10-14. Alcance exclusivo: RF-OPS-01; no se inicia otra tarea.

Corrección de cierre: `c7f61b6` acredita servicio/DB, no la API HTTP completa. Se conserva su evidencia histórica; `51f73dc` completa la ruta real, sus peticiones de prueba y la verificación independiente. Seguimiento: `odd/tasks/operacion-seguridad-v3.md`, T-OPS-01, S1–S4.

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
- Regresión del baseline `c7f61b6`: `vitest run --reporter=dot`: **301/301 pruebas**, **36/36 archivos**, código 0. Vitest 3.2.7; PostgreSQL local real; todos los nuevos fixtures son sintéticos y tienen UUID propios.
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
- El baseline `c7f61b6` carecía de adaptador HTTP; esta limitación causó la reapertura. La corrección incorpora `/api/v1/audit-events` con `school_session`, ámbito derivado de sesión, JSON canónico y `private, no-store`. No se entrega UI.
- Los eventos históricos sin colegio no se asignan ni se exponen por pertenencia actual. Una fila incompatible con el DTO falla de forma explícita; no se omite ni se inventa una identidad.
- El saneamiento reconoce claves y formatos documentados; los productores siguen obligados a no incluir secretos en metadata arbitraria. No es una clasificación semántica universal de contenido.
- Riesgos: ítem 2 (autorización/sesión y saneamiento) e ítem 5 (resolución de módulos de Next para integración real). Verificación independiente aplicada. No hay despliegue, datos reales ni publicación.

## Continuación

T-OPS-01 cerrada con servicio, persistencia y HTTP comprobados. Próximo ID: T-OPS-02, que permanece PENDING y no fue iniciada; requiere una nueva continuación autorizada.

## Corrección de integración HTTP y ODD

- ODD: `odd/tasks/operacion-seguridad-v3.md`, mismos 11 IDs del backlog y espejo íntegro Engram bajo `odd/operacion-seguridad-v3/tasks`. Solo T-OPS-01 se ejecuta.
- RED HTTP real: 6/6 pruebas fallaron con 404 antes de añadir la ruta. Un segundo intento detectó 500 de compilación por los imports `.js`; `next.config.ts` configura la resolución a TypeScript para el backend existente. No se añadieron dependencias.
- GREEN HTTP: 6/6 pruebas pasando en `tests/integration/audit-http-ops-01.test.ts`, con Next 15.5.27 en copia temporal y peticiones `fetch` reales. El servidor de prueba se detiene al finalizar; no se publica ni se despliega.
- La sesión deriva el colegio a partir de roles ADMIN vigentes: cero ámbitos →403; varios →409 `SCHOOL_CONTEXT_REQUIRED`. No se elige colegio arbitrariamente ni se toma autoridad de un ID enviado por el cliente.
- Casos HTTP: respuesta exacta/paginación, cookie contractual y MFA, cuentas/roles/epoch revocados, filtros duplicados/inesperados y estado persistido idéntico ante rechazo, ambigüedad escolar, 503 saneado con correlación. Éxitos y errores no se cachean.
- Regresión completa aislada: `vitest run --reporter=dot`, **307/307 pruebas, 37/37 archivos**, código 0; ejecutada por el verificador independiente antes de la única corrección acotada de mensajes. Tipos: código 0.
- Verificador: un bloqueo de compatibilidad resuelto; siete mensajes del servicio anterior preservados exactamente. Traducción únicamente en el nuevo adaptador HTTP. Probes de vigencia futura, evidencia real ajena, correlación inválida y filtros/estado persistido incorporados como regresión.
- Recheck posterior a la corrección: `vitest run tests/integration/audit-query-ops-01.test.ts tests/integration/audit-http-ops-01.test.ts --reporter=dot`, **14/14 pruebas**, código 0, tanto en copia aislada del verificador como en la repetición del padre. Resultado independiente PASS; sin nueva revisión completa.
- Tipos y comprobación de espacios finales: código 0. RDD OFF global confirmado sin modificarlo. Commit de corrección: **`51f73dc`**, `fix(audit): complete the verified audit HTTP endpoint`; 302 adiciones y 8 eliminaciones. Estado, evidencia y ODD se cierran después de registrar ese commit, con espejo Engram leído de vuelta y comparado.
- Nuevos archivos: `src/app/api/v1/audit-events/route.ts`, `next.config.ts`, `tests/integration/audit-http-ops-01.test.ts`, `odd/tasks/operacion-seguridad-v3.md`. El test HTTP aísla la aplicación en sistema temporal y detiene solo su proceso; no modifica compilaciones del workspace.
