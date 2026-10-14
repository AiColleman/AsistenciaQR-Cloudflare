# Bloque OPS — operación y seguridad v3
Objetivo autorizado: registrar el bloque y completar únicamente T-OPS-01. Rama: `feature/fundacion-v3`.
Entrega: `ask-on-risk`, sin PR autorizado; corrección prevista ~350 líneas desde `c7f61b6`. Runner: Vitest + PostgreSQL real + HTTP local; riesgos ítems 2 y 5.

## Specs

- **S1:** El propietario autorizó: «adelante», después de la propuesta de registrar ODD, reabrir T-OPS-01 y completar su aceptación antes de iniciar T-OPS-02.
- **S2:** Solicitud del propietario: «aqui esta instaldo el ecosistema de engram? por que no creaste o registrarte odd de este bloque **T-OPS** , ademas se implemneto la tarea actual por completo, ?». Registrar los mismos IDs del backlog, sin estados divergentes ni ejecución de otras tareas.
- **S3:** Restricción del propietario: «rcuerda que se hace tarea por tarea, avanzariamos con **T-OPS-01:**». Cerrar únicamente T-OPS-01 con evidencia y commit; conservar las demás PENDING.
- **S4:** Fuente normativa: backlog/12_operacion.md, T-OPS-01, RF-OPS-01: «Implementar/verificar operaciones `listAudit`, con autorización por objeto y errores del contrato». Completar `GET /api/v1/audit-events` según contracts/openapi.yaml y docs/03,12–14,19; sesión real, ámbito escolar comprobado, respuesta/errores canónicos y `private, no-store`. Verificar mediante peticiones HTTP reales con fixtures sintéticos y PostgreSQL, además de regresión y tipos.

## Tasks

Estos estados reflejan `control/estado_implementacion.md`; registrar una tarea no autoriza iniciarla. La única tarea autorizada en esta entrega es T-OPS-01.

| ID | Specs | Ruta | Estado | Commit/evidencia |
|---|---|---|---|---|
| T-OPS-01 | S1–S4 | inline; mapping delegado, verificación independiente por riesgos 2/5 | DONE | `c7f61b6` parcial + `51f73dc` corrección HTTP; control/evidencias/T-OPS-01.md |
| T-OPS-02 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-03 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-04 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-05 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-06 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-07 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-08 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-09 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-10 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-OPS-11 | S2–S3 (registro solamente) | no iniciada | PENDING | — |

## Log

- **L1 — 2026-10-14, solicitud original:** «aqui esta instaldo el ecosistema de engram? por que no creaste o registrarte odd de este bloque **T-OPS** , ademas se implemneto la tarea actual por completo, ?».
- **L2 — 2026-10-14, autorización:** «adelante».
- **L3 — 2026-10-14, baseline:** `c7f61b6` tiene servicio, DTO, migración 029 y pruebas pasando, pero carece de ruta HTTP y espejo ODD. DONE fue prematuro. Se conserva ese trabajo; se reabre únicamente T-OPS-01.
- **L4 — 2026-10-14, ruta:** implementación inline; lectura acotada delegada para resolver las convenciones de cookie/contexto/Next existentes. Verificador independiente después de las comprobaciones propias, por permisos y sesión (riesgo 2). Las instrucciones existentes y los contratos prevalecen sobre una nota anterior que limitaba la entrega al servicio.
- **L5 — 2026-10-14, continuidad:** completar RED HTTP, integración, GREEN, regresión, verificación independiente y commit. Sin UI/Stitch, despliegue, datos reales ni trabajo remoto. Espejo Engram bajo `odd/operacion-seguridad-v3/tasks`.
- **L6 — 2026-10-14, RED observado:** servidor Next real en copia temporal; las 6 pruebas HTTP fallaron porque `/api/v1/audit-events` devolvía 404. No se presentó como fallo de negocio un problema de herramientas.
- **L7 — 2026-10-14, decisión técnica:** cookie `school_session` y secreto de servidor existente `SESSION_SECRET`. Colegio derivado de la cuenta validada y sus roles ADMIN vigentes; si hay varios posibles, 409 `SCHOOL_CONTEXT_REQUIRED` en lugar de inventar contexto. Ningún ID de colegio enviado por cliente concede autoridad.
- **L8 — 2026-10-14, integración:** el primer intento con ruta respondió 500 antes de ejecutar el handler. Next 15.5.27 usa `experimental.extensionAlias`; se configura `.js` → `.ts/.tsx/.js` para los imports existentes del backend, sin cambiar dependencias. Riesgo adicional ítem 5 (configuración de compilación); requiere verificación con servidor real.
- **L9 — 2026-10-14, GREEN HTTP:** `vitest run tests/integration/audit-http-ops-01.test.ts --reporter=dot`: 6/6 pruebas pasando mediante peticiones a Next real en copia temporal. `tsc --noEmit --incremental false` y comprobación de espacios pasan. Resta regresión completa, verificación independiente S1–S4 y commit de corrección.
- **L10 — 2026-10-14, verificación independiente:** suite aislada 307/307 pruebas, 37/37 archivos y tipos pasan; 2 probes HTTP independientes pasan. Un bloqueo de compatibilidad: se habían traducido siete mensajes de `listAudit` preexistente. Única corrección: conservar esos mensajes y traducir únicamente la respuesta del nuevo adaptador HTTP. Probes incorporados como aserciones de regresión; recheck acotado, sin nueva revisión completa.
- **L11 — 2026-10-14, recheck final:** PASS del verificador; siete mensajes comparados con `c7f61b6`, cero diferencias. Comando focalizado `vitest run tests/integration/audit-query-ops-01.test.ts tests/integration/audit-http-ops-01.test.ts --reporter=dot`: 14/14 pruebas pasando en copia aislada y repetición del padre 14/14. S1/S2/S4 comprobados; S3 pendiente únicamente de commit y cierre documental. RDD confirmado OFF global, sin cambio de preferencia.
- **L12 — 2026-10-14, cierre:** commit de corrección `51f73dc` (`fix(audit): complete the verified audit HTTP endpoint`), 302 adiciones + 8 eliminaciones = 310 líneas de esta entrega desde `c7f61b6`. S1–S4 completos; T-OPS-01 DONE después de ese commit. Solo cierre documental posterior, sin nuevos cambios de comportamiento. Central, evidencia y espejo Engram se concilian; T-OPS-02–11 siguen PENDING. No se inicia otra tarea ni se publica el repositorio.
