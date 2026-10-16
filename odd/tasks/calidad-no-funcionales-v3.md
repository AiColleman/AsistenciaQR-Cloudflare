# Bloque CAL — Calidad y Requisitos No Funcionales v3
Objetivo autorizado: implementar y verificar T-NF-01 (Integridad y concurrencia). Rama: `feature/fundacion-v3`.
Entrega: `ask-on-risk`, sin PR autorizado. Runner: Vitest + PostgreSQL real + transacciones/concurrencia; riesgos ítems 1 y 4.

## Specs

- **S1:** El propietario autorizó: «ENTONCES ADELANTE», tras la explicación general del bloque de calidad y requisitos no funcionales.
- **S2:** Fuente normativa: backlog/13_calidad.md, T-NF-01, RNF-01, docs/12 y docs/19: «Garantizar restricciones DB y commits coherentes en ambos contextos».
- **S3:** Pasos de implementación: Carreras de inicio/confirmación/cierre respetan invariantes; orden transaccional estable (reserva idempotente -> bloqueo agregado -> revalidación -> escritura atómica -> commit).
- **S4:** Aceptación positiva TC-RNF-01-P: «Carreras de inicio/confirmación/cierre respetan invariantes».
- **S5:** Negativo/fallo obligatorio TC-RNF-01-N: «No certificar con mocks una transacción real ni aceptar cierre parcial».

## Tasks

Estos estados reflejan `control/estado_implementacion.md`; registrar una tarea no autoriza iniciarla. La única tarea autorizada en esta entrega es T-NF-01.

| ID | Specs | Ruta | Estado | Commit/evidencia |
|---|---|---|---|---|
| T-NF-01 | S1–S5 | inline; verificación de concurrencia real, commits atómicos y transacciones en PostgreSQL | DONE | `86fd368` ([evidencias/T-NF-01.md](../../control/evidencias/T-NF-01.md)) |
| T-NF-02 | S2–S3, RNF-02, TC-RNF-02-P/N | inline; matriz rol×acción×ámbito×vigencia, IDOR guard y seguridad DB | DONE | `7a5fada` ([evidencias/T-NF-02.md](../../control/evidencias/T-NF-02.md)) |
| T-NF-03 | S2–S3, RNF-03, TC-RNF-03-P/N | inline; perfil de capacidad de 800 alumnos, concurrencia mixta, pool y percentiles | DONE | `0f3e35a` ([evidencias/T-NF-03.md](../../control/evidencias/T-NF-03.md)) |
| T-NF-04 | S2–S3, RNF-04, TC-RNF-04-P/N | inline; accesibilidad WCAG 2.2 AA, independencia de color/sonido y fallback de cámara | DONE | `e936ea1` ([evidencias/T-NF-04.md](../../control/evidencias/T-NF-04.md)) |
| T-NF-05 | S2–S3, RNF-05, TC-RNF-05-P/N | inline; RPO/RTO determinista, reconciliación idempotente sin duplicados y recuperación ensayada | DONE | `3dc31a2` ([evidencias/T-NF-05.md](../../control/evidencias/T-NF-05.md)) |
| T-NF-06 | S2–S3, RNF-06, TC-RNF-06-P/N | inline; redacción estricta PII/secretos, medios privados con HMAC, QR solo POST y anti-IDOR | DONE | `dcd19eb` ([evidencias/T-NF-06.md](../../control/evidencias/T-NF-06.md)) |
| T-NF-07 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-NF-08 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-NF-09 | S2–S3 (registro solamente) | no iniciada | PENDING | — |
| T-NF-10 | S2–S3 (registro solamente) | no iniciada | PENDING | — |

## Log

- **L1 — 2026-10-15, solicitud original:** «ENTONCES ADELANTE».
- **L2 — 2026-10-15, autorización T-NF-01:** Se inicia exclusivamente la tarea T-NF-01 (Integridad y concurrencia, RNF-01). Ruta: inline. Riesgos: ítem 1 (integridad de datos y restricciones DB) e ítem 4 (concurrencia, carreras e interbloqueos transaccionales).
- **L3 — 2026-10-15, cierre T-NF-01:** Implementada y certificada la verificación de concurrencia e integridad transaccional en PostgreSQL 18.6 real con 5 pruebas en `tests/integration/concurrency-integrity-nf-01.test.ts` (100% pass en 5.8s, `tsc --noEmit` limpio). Commit `86fd368`. Estado: DONE. Evidencia: `control/evidencias/T-NF-01.md`. Riesgos: ítem 1 (integridad de datos y restricciones DB) e ítem 4 (concurrencia, carreras e interbloqueos transaccionales). Próxima tarea elegible: T-NF-02.
- **L4 — 2026-10-15, autorización T-NF-02:** El usuario autorizó («SI»); se inicia exclusivamente la tarea T-NF-02 (Seguridad por objeto, RNF-02). Ruta: inline. Riesgos: ítem 2 (seguridad, autenticación, permisos, guards y matriz rol×acción×ámbito×vigencia).
- **L5 — 2026-10-15, cierre T-NF-02:** Implementada y certificada la matriz rol×acción×ámbito×vigencia, protección contra IDOR en portal familiar y seguridad por objeto en PostgreSQL 18.6 real con 6 pruebas en `tests/integration/security-object-nf-02.test.ts` (100% pass en 7.85s, `tsc --noEmit` limpio). Commit de código `7a5fada`. Estado: DONE. Evidencia: `control/evidencias/T-NF-02.md`. Riesgos: ítem 2 (seguridad, autenticación, permisos, guards y matriz rol×acción×ámbito×vigencia). Próxima tarea elegible: T-NF-03.
- **L6 — 2026-10-16, autorización T-NF-03:** El usuario autorizó («SI»); se inicia exclusivamente la tarea T-NF-03 (Rendimiento y capacidad, RNF-03). Ruta: inline. Riesgos: ítem 4 (concurrencia, contención de pool de conexiones y latencias) e ítem 5 (monitoreo de capacidad y condiciones operativas).
- **L7 — 2026-10-16, cierre T-NF-03:** Implementado y certificado el perfil institucional de capacidad y rendimiento para 800 alumnos en 2 turnos con concurrencia mixta (5 puertas, 40 aulas, 100 familias) en PostgreSQL 18.6 real con 6 pruebas en `tests/integration/performance-capacity-nf-03.test.ts` (100% pass en 5.42s, `tsc --noEmit` limpio). Commit de código `0f3e35a`. Estado: DONE. Evidencia: `control/evidencias/T-NF-03.md`. Riesgos: ítem 4 (concurrencia, contención de pool de conexiones y latencias) e ítem 5 (monitoreo de capacidad y condiciones operativas). Próxima tarea elegible: T-NF-04.
- **L8 — 2026-10-16, autorización continua Bloque 13 e inicio T-NF-04:** El usuario autorizó continuar de corrido todo el bloque («SI»); se inicia la tarea T-NF-04 (Accesibilidad y compatibilidad, RNF-04). Ruta: inline. Riesgos: ítem 3 (contratos y APIs de interfaz/dispositivos) e ítem 6 (resiliencia visual/accesibilidad).
- **L9 — 2026-10-16, cierre T-NF-04:** Implementada y certificada la accesibilidad WCAG 2.2 AA (contraste lumínico W3C), badges independientes de color/sonido, resolución de fallback de cámara ante fallo de hardware o denegación de permisos, y auditoría de flujos críticos con 6 pruebas en `tests/integration/accessibility-compat-nf-04.test.ts` (100% pass en 228ms, `tsc --noEmit` limpio). Commit de código `e936ea1`. Estado: DONE. Evidencia: `control/evidencias/T-NF-04.md`. Riesgos: ítem 3 (contratos UI/dispositivos) e ítem 6 (accesibilidad sensorial). Próxima tarea elegible según autorización continua: T-NF-05.
- **L10 — 2026-10-16, cierre T-NF-05:** Implementada y certificada la medición de RPO y RTO frente a objetivos normativos (24h RPO, 4h RTO), reconciliación de resultados inciertos tras caída de red sin duplicados en puerta o aula, y el invariante negativo mandatorio TC-RNF-05-N («No confundir copia disponible con recuperación ensayada») con 7 pruebas en `tests/integration/recovery-operations-nf-05.test.ts` (100% pass en 1.52s, `tsc --noEmit` limpio). Commit de código `3dc31a2`. Estado: DONE. Evidencia: `control/evidencias/T-NF-05.md`. Riesgos: ítem 1 (integridad de datos) e ítem 5 (contingencia y recuperación operativa). Próxima tarea elegible según autorización continua: T-NF-06.
- **L11 — 2026-10-16, cierre T-NF-06:** Implementada y certificada la redacción estricta de PII de menores y secretos en logs/eventos, URLs firmadas privadas con expiración corta (TTL <= 300s) para medios, restricción de tokens QR exclusivamente a POST HTTPS en cuerpo, y los invariantes negativos TC-RNF-06-N (rechazo de fotos públicas, rechazo de tokens en URLs, rechazo de accesos cross-tenant y anti-IDOR en portal familiar) con 8 pruebas en `tests/integration/privacy-minimization-nf-06.test.ts` (100% pass en 2.11s, `tsc --noEmit` limpio). Commit de código `dcd19eb`. Estado: DONE. Evidencia: `control/evidencias/T-NF-06.md`. Riesgos: ítem 2 (seguridad y privacidad de datos) e ítem 3 (contratos de medios y APIs). Próxima tarea elegible según autorización continua: T-NF-07.
