# Estado de implementación

2026-12-03 — Visibilidad docente por horario `DONE`. T1 `ccfefae` retira de Hoy los turnos fuera de hora sin borrar historial. T2 conecta próxima apertura y refresco automático incluso con lista vacía. La lectura local devuelve solo24secciones de Primaria por la mañana y próxima actualización13:00. Pruebas enfocadas, tipado y revisión independiente aprobados. Siguiente fase: rediseño por grados y secciones, todavía sin integrar. [Evidencia](evidencias/T-CLA-02-turno-vigente.md).

2026-12-03 — Horarios de referencia de Puerta y Aula `DONE` en local. T1 `621e8b8` exige horario efectivo para iniciar Aula y muestra «Horario sin configurar» cuando falta. T2 guarda Aula 07:45–13:00 / 13:00–18:30 y Puerta 07:15–08:30 / 12:30–14:00, con tardanza desde 07:45 / 13:00, zona America/Lima. Revisiones, auditoría y conservación del padrón e historial verificadas. Continuar el ensayo según el turno y horario vigentes. [Evidencia](evidencias/T-CLA-02-horarios-referencia.md).

2026-12-03 — Padrón inicial y fecha del año `DONE` en local. T1 `83bdfd3` conserva el origen de la fecha y protege los padrones fijados. T2 alinea los 810 estudiantes sintéticos de 2027 al 1 de diciembre de 2026, conserva carnés e historial y permite recargar planes de Aula vacíos sin generar asistencia. Pruebas enfocadas, tipado, verificación independiente y auditoría comprobadas. Continuar la simulación de activación familiar y escaneo con los horarios configurados. [Evidencia](evidencias/T-STU-05-padron-inicial.md).

Versión documental 3.0 — Alcance de Fase 1 implementado y auditado de extremo a extremo en `T-REL-01` ([evidencias/T-REL-01.md](evidencias/T-REL-01.md)). Las revisiones visuales pendientes permanecen visibles en `REVIEW` sin inventar aprobaciones; el piloto real (`T-REL-02`), entrega (`T-REL-03`) y Fase 2 (`T-F2-*`) permanecen `PENDING`.

| Tarea | Fase | Estado | Evidencia/commit |
|---|---|---|---|
| T-FND-01 | 1 | DONE | [evidencias/T-FND-01.md](evidencias/T-FND-01.md) |
| T-FND-02 | 1 | DONE | [evidencias/T-FND-02.md](evidencias/T-FND-02.md) |
| T-FND-03 | 1 | DONE | [evidencias/T-FND-03.md](evidencias/T-FND-03.md) |
| T-FND-04 | 1 | DONE | [evidencias/T-FND-04.md](evidencias/T-FND-04.md) |
| T-FND-05 | 1 | DONE | [evidencias/T-FND-05.md](evidencias/T-FND-05.md) |
| T-FND-06 | 1 | DONE | [evidencias/T-FND-06.md](evidencias/T-FND-06.md) |
| T-IAM-01 | 1 | DONE | [evidencias/T-IAM-01.md](evidencias/T-IAM-01.md) |
| T-IAM-02 | 1 | DONE | [evidencias/T-IAM-02.md](evidencias/T-IAM-02.md) |
| T-IAM-03 | 1 | DONE | [evidencias/T-IAM-03.md](evidencias/T-IAM-03.md) |
| T-IAM-04 | 1 | DONE | [evidencias/T-IAM-04.md](evidencias/T-IAM-04.md) |
| T-SCH-01 | 1 | DONE | [evidencias/T-SCH-01.md](evidencias/T-SCH-01.md) |
| T-SCH-02 | 1 | DONE | [evidencias/T-SCH-02.md](evidencias/T-SCH-02.md) |
| T-SCH-03 | 1 | DONE | [evidencias/T-SCH-03.md](evidencias/T-SCH-03.md) |
| T-SCH-04 | 1 | DONE | [evidencias/T-SCH-04.md](evidencias/T-SCH-04.md) |
| T-SCH-05 | 1 | DONE | [evidencias/T-SCH-05.md](evidencias/T-SCH-05.md) |
| T-STU-01 | 1 | DONE | [evidencias/T-STU-01.md](evidencias/T-STU-01.md) |
| T-STU-02 | 1 | DONE | [evidencias/T-STU-02.md](evidencias/T-STU-02.md) |
| T-STU-03 | 1 | DONE | [evidencias/T-STU-03.md](evidencias/T-STU-03.md): adaptación DEC-19 verificada (migración `047`, consulta de padrón, exclusión de desactivados, protección de padrones fijados y verificación independiente PASS) |
| T-STU-04 | 1 | DONE | [evidencias/T-STU-04.md](evidencias/T-STU-04.md): adaptación DEC-19 verificada (migración `048`, parser seguro CSV/XLSX, vista previa `ROSTER` con `MATCH`/`DIFF` y totales por sección, 13/13 pruebas + verificación independiente PASS) |
| T-STU-05 | 1 | DONE | [evidencias/T-STU-05.md](evidencias/T-STU-05.md): adaptación DEC-19 verificada (`commitImport` atómico e idempotente para `ROSTER`, concurrencia + padrones fijados + selección parcial, 11/11 pruebas + verificación independiente PASS) |
| T-STU-06 | 1 | DONE | [evidencias/T-STU-06.md](evidencias/T-STU-06.md): adaptación DEC-19 verificada (`closeYear` con `expectedVersion` y `FOR UPDATE`, consulta histórica y bloqueo de escrituras en año cerrado, 11/11 pruebas + verificación independiente PASS) |
| T-FAM-01 | 1 | DONE | [evidencias/T-FAM-01.md](evidencias/T-FAM-01.md) |
| T-FAM-02 | 1 | DONE | [evidencias/T-FAM-02.md](evidencias/T-FAM-02.md) |
| T-QR-01 | 1 | DONE | [evidencias/T-QR-01.md](evidencias/T-QR-01.md) |
| T-QR-02 | 1 | DONE | [evidencias/T-QR-02.md](evidencias/T-QR-02.md) |
| T-QR-03 | 1 | DONE | [evidencias/T-QR-03.md](evidencias/T-QR-03.md) |
| T-GAT-01 | 1 | DONE | [evidencias/T-GAT-01.md](evidencias/T-GAT-01.md) |
| T-GAT-02 | 1 | DONE | [evidencias/T-GAT-02.md](evidencias/T-GAT-02.md) |
| T-GAT-03 | 1 | DONE | [evidencias/T-GAT-03.md](evidencias/T-GAT-03.md) |
| T-GAT-04 | 1 | DONE | [evidencias/T-GAT-04.md](evidencias/T-GAT-04.md) |
| T-GAT-05 | 1 | DONE | [evidencias/T-GAT-05.md](evidencias/T-GAT-05.md) |
| T-GAT-06 | 1 | DONE | [evidencias/T-GAT-06.md](evidencias/T-GAT-06.md). Cierre programado verificado el 2026-11-29. Continuación UX pendiente de autorización para el prototipo de la barra de Control de puerta. |
| T-GAT-07 | 1 | DONE | [evidencias/T-GAT-07.md](evidencias/T-GAT-07.md) |
| T-CLA-01 | 1 | DONE | [evidencias/T-CLA-01.md](evidencias/T-CLA-01.md) |
| T-CLA-02 | 1 | DONE | [evidencias/T-CLA-02.md](evidencias/T-CLA-02.md) |
| T-CLA-03 | 1 | DONE | [evidencias/T-CLA-03.md](evidencias/T-CLA-03.md) |
| T-CLA-04 | 1 | DONE | [evidencias/T-CLA-04.md](evidencias/T-CLA-04.md) |
| T-CLA-05 | 1 | DONE | [evidencias/T-CLA-05.md](evidencias/T-CLA-05.md) |
| T-CLA-06 | 1 | DONE | [evidencias/T-CLA-06.md](evidencias/T-CLA-06.md) |
| T-CLA-07 | 1 | DONE | [evidencias/T-CLA-07.md](evidencias/T-CLA-07.md) |
| T-CLA-08 | 1 | DONE | [evidencias/T-CLA-08.md](evidencias/T-CLA-08.md) |
| T-CLA-09 | 1 | DONE | [evidencias/T-CLA-09.md](evidencias/T-CLA-09.md) |
| T-CLA-10 | 1 | DONE | [evidencias/T-CLA-10.md](evidencias/T-CLA-10.md) |
| T-CLA-11 | 1 | DONE | [evidencias/T-CLA-11.md](evidencias/T-CLA-11.md) |
| T-CLA-12 | 1 | DONE | [evidencias/T-CLA-12.md](evidencias/T-CLA-12.md) |
| T-COR-01 | 1 | DONE | [evidencias/T-COR-01.md](evidencias/T-COR-01.md) |
| T-COR-02 | 1 | DONE | [evidencias/T-COR-02.md](evidencias/T-COR-02.md) |
| T-COR-03 | 1 | DONE | [evidencias/T-COR-03.md](evidencias/T-COR-03.md) |
| T-COR-04 | 1 | DONE | [evidencias/T-COR-04.md](evidencias/T-COR-04.md) |
| T-SUP-01 | 1 | DONE | [evidencias/T-SUP-01.md](evidencias/T-SUP-01.md) |
| T-SUP-02 | 1 | DONE | [evidencias/T-SUP-02.md](evidencias/T-SUP-02.md) |
| T-SUP-03 | 1 | DONE | [evidencias/T-SUP-03.md](evidencias/T-SUP-03.md) |
| T-SUP-04 | 1 | DONE | [evidencias/T-SUP-04.md](evidencias/T-SUP-04.md) |
| T-SUP-05 | 1 | DONE | [evidencias/T-SUP-05.md](evidencias/T-SUP-05.md) |
| T-POR-01 | 1 | DONE | [evidencias/T-POR-01.md](evidencias/T-POR-01.md) |
| T-POR-02 | 1 | DONE | [evidencias/T-POR-02.md](evidencias/T-POR-02.md) |
| T-POR-03 | 1 | DONE | [evidencias/T-POR-03.md](evidencias/T-POR-03.md) |
| T-POR-04 | 1 | DONE | [evidencias/T-POR-04.md](evidencias/T-POR-04.md) |
| T-REP-01 | 1 | DONE | [evidencias/T-REP-01.md](evidencias/T-REP-01.md) |
| T-REP-02 | 1 | DONE | [evidencias/T-REP-02.md](evidencias/T-REP-02.md) |
| T-REP-03 | 1 | DONE | [evidencias/T-REP-03.md](evidencias/T-REP-03.md) |
| T-REP-04 | 1 | DONE | [evidencias/T-REP-04.md](evidencias/T-REP-04.md) |
| T-OPS-01 | 1 | DONE | [evidencias/T-OPS-01.md](evidencias/T-OPS-01.md) (`51f73dc`, integración HTTP verificada) |
| T-OPS-02 | 1 | DONE | [evidencias/T-OPS-02.md](evidencias/T-OPS-02.md) (recuperación idempotente y getOperation HTTP verificados) |
| T-OPS-03 | 1 | DONE | [evidencias/T-OPS-03.md](evidencias/T-OPS-03.md) (outbox y entregas con leases/fencing verificados) |
| T-OPS-04 | 1 | DONE | [evidencias/T-OPS-04.md](evidencias/T-OPS-04.md) |
| T-OPS-05 | 1 | DONE | [evidencias/T-OPS-05.md](evidencias/T-OPS-05.md) |
| T-OPS-06 | 1 | DONE | [evidencias/T-OPS-06.md](evidencias/T-OPS-06.md) |
| T-OPS-07 | 1 | DONE | [evidencias/T-OPS-07.md](evidencias/T-OPS-07.md) |
| T-OPS-08 | 1 | DONE | [evidencias/T-OPS-08.md](evidencias/T-OPS-08.md) |
| T-OPS-09 | 1 | DONE | [evidencias/T-OPS-09.md](evidencias/T-OPS-09.md) |
| T-OPS-10 | 1 | DONE | [evidencias/T-OPS-10.md](evidencias/T-OPS-10.md) |
| T-OPS-11 | 1 | DONE | [evidencias/T-OPS-11.md](evidencias/T-OPS-11.md) |
| T-NF-01 | 1 | DONE | [evidencias/T-NF-01.md](evidencias/T-NF-01.md) |
| T-NF-02 | 1 | DONE | [evidencias/T-NF-02.md](evidencias/T-NF-02.md) |
| T-NF-03 | 1 | DONE | [evidencias/T-NF-03.md](evidencias/T-NF-03.md) |
| T-NF-04 | 1 | DONE | [evidencias/T-NF-04.md](evidencias/T-NF-04.md) |
| T-NF-05 | 1 | DONE | [evidencias/T-NF-05.md](evidencias/T-NF-05.md) |
| T-NF-06 | 1 | DONE | [evidencias/T-NF-06.md](evidencias/T-NF-06.md) |
| T-NF-07 | 1 | DONE | [evidencias/T-NF-07.md](evidencias/T-NF-07.md) |
| T-NF-08 | 1 | DONE | [evidencias/T-NF-08.md](evidencias/T-NF-08.md) |
| T-NF-09 | 1 | DONE | [evidencias/T-NF-09.md](evidencias/T-NF-09.md) |
| T-NF-10 | 1 | DONE | [evidencias/T-NF-10.md](evidencias/T-NF-10.md) |
| T-F2-01 | 2 | PENDING | — |
| T-F2-02 | 2 | PENDING | — |
| T-F2-03 | 2 | PENDING | — |
| T-F2-04 | 2 | PENDING | — |
| T-F2-05 | 2 | PENDING | — |
| T-UX-00-D | 1 | DONE | [evidencias/T-UX-00-D.md](evidencias/T-UX-00-D.md): ST-00 revisión 03 aprobada explícitamente el 2026-10-27; integración separada |
| T-UX-00-I | 1 | DONE | [evidencias/T-UX-00-I.md](evidencias/T-UX-00-I.md): integración de escritorio aprobada y recorrido básico de teclado comprobado; revisión móvil expresamente postergada por el propietario |
| T-UX-01-D | 1 | DONE | [evidencias/T-UX-01-D.md](evidencias/T-UX-01-D.md): revisión 06 aprobada explícitamente el 2026-10-17; integración separada |
| T-UX-01-I | 1 | REVIEW | [evidencias/T-UX-01-I.md](evidencias/T-UX-01-I.md): acceso y destino reales integrados; verificación de código MFA ya disponible para cuentas enroladas; validación final de escritorio pendiente |
| T-UX-02-D | 1 | DONE | [evidencias/T-UX-02-D.md](evidencias/T-UX-02-D.md): revisión 01 de escritorio aprobada; cierre documental y comprobaciones estructurales registrados; móvil postergado, integración separada |
| T-UX-02-I | 1 | REVIEW | [evidencias/T-UX-02-I.md](evidencias/T-UX-02-I.md): escritorio aprobado por el propietario; correo SMTP implementado y probado localmente; activación y prueba de correo real postergadas; móvil postergado |
| T-UX-03-D | 1 | DONE | [evidencias/T-UX-03-D.md](evidencias/T-UX-03-D.md): revisión 02 de escritorio y encabezado lateral aprobados el 2026-11-05; móvil postergado |
| T-UX-03-I | 1 | REVIEW | [evidencias/T-UX-03-I.md](evidencias/T-UX-03-I.md): integrada en `d296b4d`; 67 pruebas enfocadas, tipos y verificación independiente correctos; revisión visual integrada pendiente |
| T-UX-04-D | 1 | DONE | [evidencias/T-UX-04-D.md](evidencias/T-UX-04-D.md): revisión vigente aprobada para integración por «ahora ntegralo»; referencia final en design/ST-04/revision-aprobada.md |
| T-UX-04-I | 1 | DONE | [evidencias/T-UX-04-I.md](evidencias/T-UX-04-I.md): aprobada por el propietario; prueba de teclado real omitida por su instrucción |
| T-UX-05-D | 1 | DONE | [evidencias/T-UX-05-D.md](evidencias/T-UX-05-D.md): revisión vigente aprobada para integración por el propietario |
| T-UX-05-I | 1 | DONE | [evidencias/T-UX-05-I.md](evidencias/T-UX-05-I.md): aprobada por el propietario el 2026-11-23; prueba manual de teclado omitida por su instrucción |
| T-UX-06-D | 1 | DONE | [evidencias/T-UX-06-D.md](evidencias/T-UX-06-D.md): Padrón de estudiantes, revisión 02 aprobada explícitamente el 2026-11-23 («lo apruebo adelante lo que sigue»); integración separada |
| T-UX-06-I | 1 | DONE | [evidencias/T-UX-06-I.md](evidencias/T-UX-06-I.md): integrada en `7384cf2` y aprobada explícitamente por el propietario el 2026-11-23 («apruealo ya la pantalla 6») |
| T-UX-07-D | 1 | DONE | [evidencias/T-UX-07-D.md](evidencias/T-UX-07-D.md): Importación y revisión por fila, revisión 01 aprobada explícitamente el 2026-11-23 («me gusta integralo»); integración separada |
| T-UX-07-I | 1 | DONE | [evidencias/T-UX-07-I.md](evidencias/T-UX-07-I.md): integrada en `0434f16` y aprobada explícitamente por el propietario el 2026-11-23 («aprobada») |
| T-UX-08-D | 1 | DONE | [evidencias/T-UX-08-D.md](evidencias/T-UX-08-D.md): Personal del colegio (DEC-20 + DEC-22 / ADR-19), revisión 02 aprobada explícitamente el 2026-11-25 («aprobado implemntlo», `93d5cfd`) |
| T-UX-08-I | 1 | DONE | [evidencias/T-UX-08-I.md](evidencias/T-UX-08-I.md): integrada en `/workspace` + `/api/v1/staff/*` + migración `050` + backend `DEC-22` (operación automática por rol activo `CONTROL_STAFF`/`TEACHER`); 66/66 pruebas backend, `typecheck` y verificación independiente Pass 3 `PASS` |
| T-UX-09-D | 1 | DESCARTADA | Retirada del alcance por `DEC-22` (`ADR-19`: sin tutorías, primeros registradores ni suplencias) |
| T-UX-09-I | 1 | DESCARTADA | Retirada del alcance por `DEC-22` (`ADR-19`: sin tutorías, primeros registradores ni suplencias) |
| T-UX-10-D | 1 | DONE | [evidencias/T-UX-10-D.md](evidencias/T-UX-10-D.md): Apoderados y vínculos híbrido (DEC-20 + DEC-23 / ADR-20), revisión 01 aprobada explícitamente el 2026-11-25 («APRUEBO EL DISEÑO E INTEGRALO AL SISTEMA Y TAMBIEN EL BAKEND») |
| T-UX-10-I | 1 | DONE | [evidencias/T-UX-10-I.md](evidencias/T-UX-10-I.md): integrada en `58743e4` / `229b11e` (`/workspace` + `/api/v1/families/*` + `/api/v1/access/family-code` + edición de contacto + revocación de QR pendiente + mapeo de columnas); pruebas enfocadas, `typecheck` y `verify` PASS |
| T-UX-11-D | 1 | DONE | [evidencias/T-UX-11-D.md](evidencias/T-UX-11-D.md): Carnets y credenciales, revisión 02 aprobada explícitamente el 2026-11-24 («integralo», `893b906`); integración separada |
| T-UX-11-I | 1 | DONE | [evidencias/T-UX-11-I.md](evidencias/T-UX-11-I.md): integrada en `0029376` y aprobada explícitamente por el propietario el 2026-11-24 («esta aprbada») |
| T-UX-12-D | 1 | DONE | [evidencias/T-UX-12-D.md](evidencias/T-UX-12-D.md): Control de puerta unificado (DEC-20: ST-12+13+14), revisión 01 aprobada explícitamente el 2026-11-24 («ya implementalo», `b2a12c1`) |
| T-UX-12-I | 1 | DONE | [evidencias/T-UX-12-I.md](evidencias/T-UX-12-I.md): integrada en `/workspace` + `/api/v1/gate/*` + migración `049` (interruptores Puerta/Aula DEC-20); 74/74 pruebas backend, `typecheck` y verificación independiente de seguridad PASS |
| T-UX-13-D | 1 | CONSOLIDATED | Absorbida en `ST-12` (`T-UX-12-D` / `T-UX-12-I`) por `DEC-20` (`ADR-17`) |
| T-UX-13-I | 1 | CONSOLIDATED | Absorbida en `ST-12` (`T-UX-12-D` / `T-UX-12-I`) por `DEC-20` (`ADR-17`) |
| T-UX-14-D | 1 | CONSOLIDATED | Absorbida en `ST-12` (`T-UX-12-D` / `T-UX-12-I`) por `DEC-20` (`ADR-17`) |
| T-UX-14-I | 1 | CONSOLIDATED | Absorbida en `ST-12` (`T-UX-12-D` / `T-UX-12-I`) por `DEC-20` (`ADR-17`) |
| T-UX-15-D | 1 | DONE | [evidencias/T-UX-15-D.md](evidencias/T-UX-15-D.md): Asistencia en aula unificada (DEC-20 + DEC-21: Vista Docente + Monitor Admin), revisión 02 aprobada explícitamente el 2026-11-25 («LO APRUEBO IMPLEMENTALO») |
| T-UX-15-I | 1 | DONE | [evidencias/T-UX-15-I.md](evidencias/T-UX-15-I.md): integrada en `/workspace` (Vista Docente + Monitor en Tiempo Real Admin) + 17 rutas `/api/v1/classroom/*` (`DEC-18`/`DEC-20`/`DEC-21`); 143/143 pruebas backend, `typecheck` y verificación independiente de seguridad PASS |
| T-UX-16-D | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-16-I | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-17-D | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-17-I | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-18-D | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-18-I | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-19-D | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-19-I | 1 | CONSOLIDATED | Absorbida en `ST-15` (`T-UX-15-D` / `T-UX-15-I`) por `DEC-20` (`ADR-17`) |
| T-UX-20-D | 1 | DESCARTADA | Retirada del alcance consolidado por `DEC-20` (`ADR-17`) |
| T-UX-20-I | 1 | DESCARTADA | Retirada del alcance consolidado por `DEC-20` (`ADR-17`) |
| T-UX-21-D | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-21-I | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-22-D | 1 | DESCARTADA | Retirada del alcance frontend consolidado por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); reapertura cubierta en `ST-15` y backend `T-CLA-12` / `T-COR-04` |
| T-UX-22-I | 1 | DESCARTADA | Retirada del alcance frontend consolidado por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); reapertura cubierta en `ST-15` y backend `T-CLA-12` / `T-COR-04` |
| T-UX-23-D | 1 | DONE | [evidencias/T-UX-23-D.md](evidencias/T-UX-23-D.md): Supervisión y reportes (DEC-20: ST-21+23+24+25), revisión 02 aprobada el 2026-11-25 (`35aaf7d`) |
| T-UX-23-I | 1 | DONE | [evidencias/T-UX-23-I.md](evidencias/T-UX-23-I.md): integrada en `38d769a` / `dd30a54` (`/workspace` + `/api/v1/supervision/dashboard` + `/api/v1/exports/*`); pruebas enfocadas, `typecheck` y `verify` PASS |
| T-UX-24-D | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) y sin tutoría por `DEC-22` ([ADR-19](../docs/adr/ADR-19.md)) |
| T-UX-24-I | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) y sin tutoría por `DEC-22` ([ADR-19](../docs/adr/ADR-19.md)) |
| T-UX-25-D | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-25-I | 1 | CONSOLIDATED | Absorbida en `ST-23` (`T-UX-23-D` / `T-UX-23-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-26-D | 1 | DONE | [evidencias/T-UX-26-D.md](evidencias/T-UX-26-D.md): Portal familiar (DEC-20 + DEC-23), revisión 04 aprobada explícitamente el 2026-11-26 (`e82ac2f`, «entonces adelnte») |
| T-UX-26-I | 1 | DONE | [evidencias/T-UX-26-I.md](evidencias/T-UX-26-I.md): Portal familiar integrado en `7dd84f9` (`/workspace` + `/api/v1/portal/*`, solo lectura, controles Puerta/Aula, cierre de sesión lateral, meses/resumen dinámicos, datos reales). 8/8 pruebas nuevas, 28/28 regresiones, `typecheck` y `verify` Pass 2 `PASS` |
| T-UX-27-D | 1 | CONSOLIDATED | Absorbida en `ST-26` (`T-UX-26-D` / `T-UX-26-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-27-I | 1 | CONSOLIDATED | Absorbida en `ST-26` (`T-UX-26-D` / `T-UX-26-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-28-D | 1 | CONSOLIDATED | Absorbida en `ST-26` (`T-UX-26-D` / `T-UX-26-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-28-I | 1 | CONSOLIDATED | Absorbida en `ST-26` (`T-UX-26-D` / `T-UX-26-I`) por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)) |
| T-UX-29-D | 1 | CONSOLIDATED | Absorbida en `ST-26` (consulta en solo lectura) y `ST-10` (edición administrativa verificada) por `DEC-20` + `DEC-23` ([ADR-20](../docs/adr/ADR-20.md)) |
| T-UX-29-I | 1 | CONSOLIDATED | Absorbida en `ST-26` (consulta en solo lectura) y `ST-10` (edición administrativa verificada) por `DEC-20` + `DEC-23` ([ADR-20](../docs/adr/ADR-20.md)) |
| T-UX-30-D | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); auditoría garantizada en backend `T-OPS-01` |
| T-UX-30-I | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); auditoría garantizada en backend `T-OPS-01` |
| T-UX-31-D | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); jobs/respaldos/salud activos en `T-OPS-05..09` |
| T-UX-31-I | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); jobs/respaldos/salud activos en `T-OPS-05..09` |
| T-UX-32-D | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); cubierta por carnet PVC CR-80 en `ST-11` y exportación en `ST-23` |
| T-UX-32-I | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); cubierta por carnet PVC CR-80 en `ST-11` y exportación en `ST-23` |
| T-UX-33-D | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); estados visibles en cada superficie real |
| T-UX-33-I | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); estados visibles en cada superficie real |
| T-UX-34-D | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); retención y privacidad activas en backend `T-OPS-06` |
| T-UX-34-I | 1 | DESCARTADA | Retirada del alcance frontend por `DEC-20` ([ADR-17](../docs/adr/ADR-17.md)); retención y privacidad activas en backend `T-OPS-06` |
| T-REL-01 | 1 | DONE | [evidencias/T-REL-01.md](evidencias/T-REL-01.md): auditoría final de cobertura, permisos por rol, cero llamadas externas de asistencia, validador documental (0 errores), `next build` y suite backend global en PostgreSQL real |
| T-REL-02 | 1 | PENDING | — |
| T-REL-03 | 1 | PENDING | — |

## Continuación frontend — 2026-10-16

T-UX-00-I tiene una entrega acotada a la landing pública, autorizada explícitamente por el propietario. T-UX-00-D sigue REVIEW para el sistema visual y navegación completos; la aprobación de `compacto.html` habilita únicamente su integración como portada. El resto de pantallas no se inició. La generación será directa con Codex, usando esta landing como base; Stitch ya no es obligatorio.

La ruta raíz sirve HTML y datos de demostración, sin autenticación ficticia ni escrituras de asistencia. Ver [evidencia](evidencias/T-UX-00-I.md) y [especificación de la entrega](../odd/tasks/landing-v3.md) para comprobaciones y punto exacto de continuación.

Corrección posterior autorizada: coordinar la entrada de la portada con la salida del preloader; regresión enfocada 6/6 PASS, sin comprobación visual. El propietario autorizó push de `feature/fundacion-v3`; no se abrió otra pantalla ni se cerró el alcance completo de T-UX-00-I. A partir de esta instrucción, navegador y capturas requieren solicitud explícita del propietario. Próximo punto: revisión del propietario y continuación de ST-00 pendiente.

T-UX-00-D retomada por «okeya delante .»: propuesta local ST-00 revisión 01 en `public/design/st-00/index.html`, con perfiles, contextos, componentes y estados ficticios. Ver [revisión](../design/ST-00/revision-01.md) y [evidencia](evidencias/T-UX-00-D.md). Pruebas enfocadas 13/13 PASS (7 ST-00, 6 landing); HTML/CSS/JS HTTP 200. Estado REVIEW por aprobación pendiente; no iniciar T-UX-00-I ni login hasta cerrar esta tarea. No se efectuó inspección visual. Continuación exacta: aprobación o ajustes de la propuesta 01.

## Prioridad de acceso — 2026-10-17

Instrucción posterior «empecemos por inicio de sesion» y «hazlo, despues se implementa con mi provación»: se prepara únicamente T-UX-01-D, sustituyendo la espera anterior para diseñar login. ST-00 permanece REVIEW; no se declara aprobado ni se integra. Nueva propuesta en `/design/st-01/index.html`, con [revisión](../design/ST-01/revision-01.md) y [evidencia](evidencias/T-UX-01-D.md). Prueba enfocada 6/6 PASS; sin inspección visual de esta propuesta. T-UX-01-I sigue PENDING. Continuación exacta: aprobación o ajustes de la revisión 01 de acceso.

La revisión de acceso y sus recursos responden HTTP 200 en la vista local, tras restablecer el servidor detenido. La fotografía usada es la existente de la landing, sin fallback externo de aula. No se modificaron el archivo de referencia aportado, la landing ni el backend.

## Integración de acceso — 2026-10-17

La aprobación explícita de revisión 06 sustituye el punto de continuación anterior: T-UX-01-D quedó DONE en `e40932a`. T-UX-01-I conecta `/login` y los accesos de la landing con login, consulta de sesión y logout reales. La tabla PostgreSQL de límites distribuidos está aplicada localmente; configuración privada fuera de Git.

Pruebas enfocadas: 18 unitarias/landing y 12 PostgreSQL PASS; typecheck PASS. Verificación independiente en copia temporal: mismos resultados y tres probes adicionales PASS, sin bloqueos reproducidos. Corrección posterior del restablecimiento de contraseña/accesibilidad: RED observado, GREEN y recheck independiente de cuatro tests PASS. Sin build, suite global, navegador ni capturas. RDD continúa OFF.

T-UX-01-I queda REVIEW por el contexto de destino y MFA pendientes; recuperación/activación corresponden a ST-02. No se inició otra tarea. Continuación exacta: revisar el acceso integrado y resolver esas dependencias manteniendo esta tarea abierta, sin declarar aceptación completa de RF-IAM-01. Preferencias reutilizables: [decisiones frontend](../design/frontend-decisions.md). Sin push, PR o despliegue.

## Avisos integrados — revisión 08, 2026-10-20

El propietario aprobó «esta bien implemntalo». [Revisión 08](../design/ST-01/revision-08.md) integrada en el acceso real con avisos encima de los campos, icono/título/superficie y bloqueo recuperable mediante Retry-After real. Credenciales incorrectas y cuenta inactiva conservan el mismo error público. Comprobación final: 23/23 pruebas enfocadas y typecheck PASS; verificador independiente en copia temporal: 20/20 candidato, 12/12 base y 14 escenarios PASS, sin bloqueos nuevos. Sin build, suite global, push, PR ni despliegue. T-UX-01-I sigue REVIEW por contexto/MFA. Continuación: conservar esta tarea abierta y resolver sus dependencias antes de declarar aceptación completa; el tamaño de rótulos heredados sigue pendiente de decisión separada.

## Continuación ST-00 — 2026-10-20

T-UX-00-D sigue REVIEW. El propietario autorizó retomar la propuesta: «aya entonces adelante». Revisión 02 preparada en `public/design/st-00/revision-02.html`; brief `design/ST-00/revision-02.md` y evidencia `control/evidencias/T-UX-00-D.md`. Siguiente paso exacto: revisión del propietario y aprobación explícita antes de integrar T-UX-00-I. Sin tests, build, commit ni navegador del borrador; comprobaciones estructurales y recursos HTTP 200. El acceso aprobado permanece integrado en sus commits anteriores.

## Continuación ST-00 revisión 03 — 2026-10-20

T-UX-00-D sigue REVIEW. El propietario rechazó 02, pidió inspección visual y sugerencias, y autorizó otra propuesta con «entonces nuevamente haces ?». Revisión vigente: `public/design/st-00/revision-03.html`; brief `design/ST-00/revision-03.md`. Nueva composición y feedback de hover/foco/pulsación preparados; modelo ficticio conservado. Recursos HTTP 200, sintaxis y lectura estructural correctos. Sin tests, build, commit ni inspección visual de 03. Próximo paso: revisión/aprobación explícita del propietario antes de integrar T-UX-00-I.

Actualización ST-00 revisión03: retirados foto, enlace a componentes y frase del pie lateral por instrucción del propietario. Encabezado conservado mientras se presenta recomendación tipográfica sin cápsula MPB y nombre en dos líneas. Punto pendiente: decisión sobre ese encabezado; sin integración real.

Encabezado ST-00 aplicado por «entonces ya palicalo»: nombre en dos líneas, sin cápsula MPB, descriptor secundario y divisor antes del menú en revisión03. Fuente y HTML/CSS servidos HTTP200 correctos; sin tests, build, commit ni navegador. Sigue pendiente la aceptación completa de T-UX-00-D antes de integración.


## Punto de cierre — 2026-10-20

El propietario dice «guarda en engram que me voy a dormir». Detener aquí el trabajo; no continuar tareas durante su ausencia. ST-00 revisión03 sigue siendo un prototipo, no está integrado en la aplicación. Pie lateral eliminado; encabezado aprobado/aplicado con nombre en dos líneas, sin cápsula MPB. Los avisos de login08 sí se integraron antes en la aplicación, commits `762f7d5` y `32e0a97`, con 23/23 pruebas enfocadas y typecheck correctos.

Logo oficial recibido (247×247 px), conservado como referencia en `design/ST-00/assets/school-logo-original.png`, sin enlazarlo a la UI. Recomendación presentada: colocarlo arriba del nombre, alineado a la izquierda, a 48–56 px de alto, preservando colores/proporciones. **Colocación aún no autorizada ni aplicada**. Primer paso al volver: retomar la decisión del logo y la revisión completa de ST-00 antes de integrar T-UX-00-I. URL de referencia: `http://127.0.0.1:47834/design/st-00/revision-03.html` (puede requerir reiniciar el servidor local). Los borradores02/03 y sus documentos siguen sin commit. No iniciar MFA ni otros módulos.

## Vista ST-00 sin logo — 2026-10-27

El propietario indica «correlo para verlo visualmente, va ir ya sin logo». Queda resuelta la decisión pendiente: conservar el encabezado tipográfico sin colocar el logo; el archivo original permanece como referencia. Servidor estático reiniciado en `http://127.0.0.1:47834`, limitado a `public/`. Revisión 03 HTTP 200, abierta y visible en el navegador integrado; captura de la vista docente confirma carga y encabezado sin logo. Sin cambios de código, pruebas, build ni commit. T-UX-00-D permanece REVIEW; próximo paso: revisión del propietario antes de integrar T-UX-00-I.

Continuación: «adelante» aprueba la propuesta de firma institucional para el encabezado. Aplicada en revisión 03: «I.E.P.» pequeño arriba, nombre en dos líneas con Fraunces regular, descriptor separado y divisor tenue; carmín y decisión sin logo conservados. Ajuste del prototipo únicamente; próximo paso: revisión del propietario, con T-UX-00-D en REVIEW.

Recuperación por «no noto ningun cambio»: reproducidos HTML anterior y CSS viejo en el navegador. Referencia de estilos versionada con `?v=20261027-brand`; pestaña recargada y nuevo encabezado confirmado con captura y estilos computados (Inter 11 px, nombre regular 24 px/30 px, descriptor separado 16 px). La vista actual ya está actualizada; aprobación completa de ST-00 sigue pendiente. Sin tests, build ni commit.

## Aprobación ST-00 — 2026-10-27

«si a nusro sistema, rapido» confirma la integración de toda la pantalla en la aplicación real. T-UX-00-D pasa a DONE con la revisión 03 sin logo. Cerrar primero su unidad y commit; después integrar T-UX-00-I de forma secuencial con contratos reales, pruebas enfocadas y verificación independiente del acceso. No trasladar perfiles, permisos ni asistencia ficticios del prototipo. Sin despliegue ni push autorizados por esta instrucción.

## ST-00 integrado — 2026-10-27

Diseño cerrado en `564f224`; integración en `e14afce`. `/workspace` integra la revisión 03 sin logo con identidad, roles por colegio, secciones/turnos/vínculos vigentes, selección compatible y cierre de sesión reales. `/api/v1/workspace` es una lectura propia privada, sin ampliar SessionView ni exponer documentos/correo/credenciales. Login dirige al espacio tras verificar sesión y MFA cuando corresponda. No se trasladan los controles ni registros ficticios; los módulos posteriores indican que no están habilitados. Fecha actual calculada por el servidor en la zona del colegio.

Pruebas finales: 35/35 enfocadas PASS y typecheck PASS. Verificación independiente en copias temporales: 30/30 candidato inicial, 23/23 regresión base y 8/8 auth HTTP; detectó pérdida de sección al pasar por puerta, corregida con memoria separada por colegio/rol/tipo y regresión incorporada. Recheck limitado: 1 PASS, 10 omitidas por filtro, sin bloqueos restantes. Servidor Next local `127.0.0.1:3000`: workspace/login/JS HTTP 200 y API anónima 401. Sin build, suite global, navegador, despliegue ni push. T-UX-00-I queda REVIEW por revisión del propietario sobre la implementación; no iniciar otro módulo. MFA conserva su bloqueo existente y su interfaz pendiente. Risk: item 2 (contexto privado autenticado), item 3 (destino del cliente de login compartido).

Acceso de revisión solicitado con «DAME CREDENCIALES PARA ENTRAR»: cuenta local sintética creada con rol docente, colegio/sección propios y ningún estudiante. No se guarda contraseña en archivos o memoria externa. Entrada comprobada: `http://localhost:3000/login` (login/contexto/logout 200); usar este hostname, ya que el POST por `127.0.0.1` devuelve 403 de origen. Guardas y MFA intactos. Verificación independiente confirmó el ámbito mínimo y vigencias; navegador abierto en localhost. Próximo paso: revisión del propietario con la cuenta de prueba, T-UX-00-I sigue REVIEW.

## Demos por rol y acceso corregido — 2026-10-27

Actualización posterior: el propietario confirma «ST 00 PASA YA LO REVISE». Aprobación de escritorio registrada en la evidencia de T-UX-00-I. Quedan pendientes la comprobación del recorrido de teclado integrado y, por instrucción expresa del propietario, la eventual revisión móvil al final de la integración web. No atribuir resultados que no se observaron.

Solicitud posterior explícita: una demo para administrador, docente, portero y apoderado. Corrección de entrada en `32c31fb`: GET del alias local redirige al APP_URL canónico en desarrollo, sin relajar POST/CSRF ni producción. Implementada verificación MFA real con cookie rotada/Ack y refresco de sesión, límite de intentos por cuenta y claim atómico de código para impedir reutilización concurrente. La demo ADMIN exige este paso.

Continuación ST-02: el propietario confirma «ESTA BIEN GUARDA EN NEGRAM PARA MAS TARDE IMPLEMENTARLO». Revisión 01 de escritorio aceptada; guardar el punto exacto y no iniciar T-UX-02-I hasta que el propietario retome la implementación. Móvil permanece postergado. El cierre de T-UX-02-D y su commit están pendientes.

`npm run demo:seed` provisiona cuatro cuentas sintéticas distintas en un colegio propio con sección/vínculo/grants correspondientes; no sobrescribe cuentas ajenas. Credenciales aleatorias y clave MFA quedan solo en `scratch/local-demo-access.json`, ignorado por Git. `npm run demo:code` devuelve el código actual del administrador; nunca existe un endpoint público para obtenerlo. Producción y destinos de DB no loopback/desconocidos se rechazan antes de I/O.

51/51 pruebas enfocadas y tipos PASS; 7/7 probes independientes incorporados y tipos PASS después de corregir la validación del hostname de connectionString. Verificador: 51/51 candidato, 29/29 base y un solo ganador entre ocho claims concurrentes. Bloqueo del guard remoto reproducido RED, corregido y recheck limitado 1 PASS/1 omitida por filtro. Cuatro roles comprobados por HTTP real: login/contexto/logout 200; ADMIN pendiente 403, MFA 200, repetición de código 429. El ingreso de docente también se completó desde la pestaña del propietario tras recargar el formulario antiguo; quedó abierto `http://localhost:3000/workspace`. Revisar con el propietario, sin iniciar otra pantalla ni modificar la tipografía pendiente del login. Risk: items 2, 3 y 4 (autenticación/MFA, login compartido y claims concurrentes).

## Cierre ST-02 de escritorio — 2026-10-28

«okey adelante» retoma el cierre documental y versionado de T-UX-02-D. Revisión 01 aprobada el 2026-10-27; misma maqueta aceptada, cinco vistas de muestra. Backlog, registro visual, brief y evidencia conciliados; T-UX-02-D DONE para escritorio. Sintaxis Node, IDs únicos, recursos locales y aislamiento de red/almacenamiento comprobados. No se ejecutan pruebas de identidad sobre la maqueta, navegador, capturas, móvil, build ni suite global. RDD global OFF comprobado.

Diseño y cierre versionados en `4dee754` (`design(auth): save approved ST-02 desktop flows`); evidencia y log conservan esa identidad. Siguiente ID elegible T-UX-02-I; las demás dependencias están DONE. T-UX-01-I permanece REVIEW para validación final de escritorio, sin bloquear las dependencias de ST-02. Móvil sigue postergado. Sin push ni despliegue.

## Integración ST-02 — 2026-10-28

T-UX-02-I integra la revisión 01 aprobada en `/access` y la conecta desde login. Aceptación de invitación, nueva contraseña y setup/verificación MFA usan contratos reales; controles de revisión y confirmaciones ficticias retirados. El fragmento transitorio del enlace se elimina al leerlo; tokens solo en cuerpo POST, sin almacenamiento. Enrolamiento conserva el MFA vigente y rechaza sesiones revocadas; consumo de tokens serializado dentro de transacción.

Comprobaciones: 50/50 enfocadas y typecheck PASS; verificación independiente en copia temporal: 67/67 candidato y módulos IAM existentes PASS, 3/3 límites y estado persistido PASS. Un bloqueo DOM por código MFA incorrecto tuvo una sola corrección; regresiones incorporadas, 14/14 enfocadas y typecheck PASS. Recheck independiente limitado: 4 PASS, 2 omitidas intencionalmente por filtro. Sin navegador, capturas, móvil, build, suite global, push ni despliegue; RDD global OFF.

Integración y pruebas versionadas en `60a48c9` (`feat(auth): integrate approved ST-02 access flows`). Continuación exacta: T-UX-02-I permanece REVIEW. Falta revisión final de escritorio del propietario y definir/configurar una entrega institucional de correo; la solicitud de recuperación responde 503 sin generar token mientras no exista una cola real. No se afirma correo enviado ni aceptación completa de RF-IAM-02. No iniciar otro ID. T-UX-01-I conserva su validación final de escritorio pendiente. Risk: items 2, 3 y 4 (autenticación/MFA, comportamiento compartido de identidad y consumo concurrente de tokens).

## Correo ST-02 implementado — 2026-10-28

SMTP configurable y worker de recuperación entregados en `848df69`, con cola cifrada y migración 044 aplicada en loopback. 24/24 pruebas enfocadas, tipos y diff correctos; recheck independiente de concurrencia 2 PASS/3 omitidas, bloqueo resuelto. La prueba recibió y consumió un enlace SMTP local, revocó sesión previa y conservó MFA. Guía: docs/24_correo_de_identidad.md. No falta código de entrega; faltan datos/autorización SMTP reales y revisión final de escritorio. T-UX-02-I REVIEW; no iniciar otro ID. Sin navegador, móvil, suite global, SMTP externo, push o despliegue. Risk: items 1–5.

## Correo real postergado por el propietario

«lo hay que dear para despues, que sigue» posterga crear/configurar la cuenta emisora y activar SMTP real. T-UX-02-I conserva REVIEW; código y prueba local ya entregados, sin aprobación visual inventada. Según backlog/00 puede proponerse una tarea independiente: T-UX-03-D (Estructura escolar y configuración), PENDING, con T-FND-06 y T-UX-00-D DONE. Esta consulta no inicia diseño ni integración. Móvil postergado, sin credenciales/SMTP externo. Siguiente acción: propuesta de escritorio ST-03 cuando el propietario indique avanzar.

## Aprobación ST-02 y continuación — 2026-10-29

El propietario indica «ST-02 DALO POR APROBADO PARA CONINUAR CON LA SIGUIENE PANATALLA». Se registra su aprobación de escritorio y se autoriza iniciar T-UX-03-D. La activación y la prueba de SMTP real permanecen postergadas; por ese pendiente T-UX-02-I conserva REVIEW. Móvil postergado.

## Propuesta ST-03 — 2026-10-29

T-UX-03-D en REVIEW: revisión 01 de escritorio en `public/design/st-03/index.html`, brief `design/ST-03/revision-01.md` y evidencia `control/evidencias/T-UX-03-D.md`. La propuesta usa datos ficticios y separa sección académica y asignación física. Falta revisión y aprobación explícita del propietario; integración y móvil pendientes. No se abrió navegador ni se generaron capturas.

## Revisión del lateral ST-03 — 2026-11-05

«adelante, pero el lader no me esta gustando» solicita avanzar con un ajuste del encabezado señalado. T-UX-03-D permanece REVIEW con revisión 02: I.E.P., nombre en dos líneas y descriptor apilados, sin el flex horizontal heredado. El navegador de revisión solicitado muestra la propuesta actualizada. Sintaxis JavaScript, lectura estructural, detector de layout y diff correctos. Brief en `design/ST-03/revision-02.md`; ajuste sin commit. Continuación exacta: aprobación del encabezado revisado antes de cerrar T-UX-03-D e iniciar T-UX-03-I. SMTP real y móvil siguen postergados.

## Cierre de diseño ST-03 — 2026-11-05

«estas trabajando bajo la metodologia odd de gentle ai verdad?, implemena esa pantalla» aprueba ST-03 revisión 02 y autoriza implementación bajo ODD. T-UX-03-D DONE para escritorio; cierre y commit antes de iniciar T-UX-03-I. Sin nueva inspección visual. SMTP real y móvil siguen postergados.

## Integración ST-03 autorizada — 2026-11-05

T-UX-03-D cerrada en `4d016e6`; T-UX-03-I es el único ID en ejecución. Especificación y log: `odd/tasks/st-03-estructura-integrada.md`, con copia en Engram. Implementación acotada a cliente y servidor de esta capacidad; verificación independiente pendiente por datos, permisos, contratos y concurrencia. Sin pruebas globales, inspección visual automática, móvil, SMTP real, push ni despliegue.

## ST-03 integrada y verificada — 2026-11-05

Implementación `d296b4d`: espacio del administrador → Estructura escolar, con datos/acciones reales de configuración, años, catálogos, secciones y salones; historial preservado, permisos/versiones y replay transaccional. Migración045 aplicada en loopback. Padre:38+26 pruebas enfocadas PASS y tipos PASS. Verificador independiente:64/64 candidato,25/25 baseline y3probes end-to-end PASS; snapshot ampliado1/1 PASS. Los3probes quedan conservados en `tests/integration/structure-st03-boundary.test.ts`, repetidos por el padre3/3 PASS;67 pruebas distintas en total y tipos correctos.

T-UX-03-I REVIEW solo por validación visual del propietario sobre la integración; ninguna pantalla siguiente iniciada. Próximo paso exacto: revisión de escritorio integrada cuando el propietario la solicite. Móvil y SMTP real siguen postergados. Sin navegador/capturas en la integración, suite global/build, push o despliegue. Parser YAML opcional no disponible; revisión estructural registrada. Risk: items1–4.

## Propuesta directa ST-04 — 2026-11-05

El propietario solicita «aho quiero que tu hagas la panatalla recuerda profesional formal ordenado nada de generico, novedoso inovador», después de valorar negativamente la propuesta de Stitch. Se prepara `public/design/st-04/index.html` como revisión 01 de escritorio, con brief y evidencia; T-UX-04-D queda REVIEW. No hay aprobación ni integración de ST-04. T-UX-03-I conserva REVIEW para validación visual de su integración. Móvil y SMTP real siguen postergados.

## Revisión 02 de ST-04 — 2026-11-05

El propietario acepta preparar una propuesta con calendario ampliado, detalle lateral, intervalos y vista previa por contexto. La revisión 02 está en `public/design/st-04/index.html`; la anterior se conserva en `revision-01.html`. T-UX-04-D sigue REVIEW. Punto de continuación: presentar la propuesta y esperar valoración; no ejecutar más pruebas sobre el prototipo. El propietario reiteró que las pruebas se realizan recién en implementación. No hay aprobación del resultado, integración ni commit.

## Decisión de asistencia obligatoria — 2026-11-05

El propietario indica que no existen exenciones individuales y que todos los estudiantes esperados deben registrar asistencia; aprueba identificar la falta de ingreso automáticamente al cierre de puerta. DEC-16 y [ADR-14](../docs/adr/ADR-14.md) documentan la decisión, preservan la independencia de aula, los días no lectivos y la revisión por incidencias. La documentación objetivo se actualiza sin modificar código, datos ni contratos técnicos existentes. Su adaptación y el tratamiento de exenciones históricas permanecen pendientes. T-UX-04-D sigue REVIEW; el siguiente paso de diseño es explicar las acciones al propietario y preparar una revisión de ST-04 en Figma Make sin exenciones individuales. No ejecutar pruebas del prototipo.

**Continuación:** el propietario aceptó preparar el prompt tras la explicación de la pantalla. Se preparó `prompts/stitch/ST-04-figma-ajustes.md` (retirado luego por `DEC-20`), para aplicar en el proyecto existente de Figma Make. Pendiente: que el propietario lo use y revise el resultado, una pantalla a la vez. No se generó ni aprobó una nueva revisión y no se autoriza integración por la preparación del prompt.

También se prepararon para revisión `prompts/figma-make/asistencia-escolar-ui.md` y `prompts/figma-make/contexto-st-04.md` (retirados luego por `DEC-20`), destinados a Figma Make. Una captura del propietario mostró la habilidad en «Creado por ti» y el contexto en un diálogo aún sin confirmar; no consta una generación con ellos. La continuación inmediata pasó a Stitch por agotamiento de créditos.

**Continuación en Stitch:** el propietario comunicó que se agotaron los créditos de Figma y propuso usar Stitch. Se creó el proyecto privado [ST-04](https://stitch.withgoogle.com/projects/353974042581631478) con una sola pantalla de escritorio mediante `GEMINI_3_8_FLASH` y prompt adaptado (`prompts/stitch/ST-04-stitch-2026.md`, retirado luego por `DEC-20`). La llamada inicial perdió la respuesta por transporte; la pantalla `37e1ccac35bc4683b241546c66e68240` se recuperó por consulta posterior, sin repetir la generación. La referencia de Figma se describió en texto; no se adjuntó su imagen ni código. Pendiente: valoración del propietario. T-UX-04-D sigue REVIEW y la integración continúa pendiente; no se ejecutaron pruebas del prototipo.

**Revisión local posterior:** el propietario rechazó el segundo resultado de Stitch y pidió corregir el ZIP de Figma conservando su estilo. La copia revisada está en `design/ST-04/figma-preview`, disponible durante la ejecución local en `http://127.0.0.1:47836/`. Incluye calendario, períodos y horarios de ejemplo sin exenciones individuales. La simulación por sección y la regla de tardanza igual al cierre permanecen pendientes. No se ejecutaron pruebas, build, typecheck ni revisión visual. T-UX-04-D sigue REVIEW, pendiente de valoración; no hay integración.

**Corrección de acceso local:** el propietario mostró que `47836` no era accesible desde su navegador. Se inició Vite fuera del entorno aislado en `http://127.0.0.1:47837/`; una solicitud local respondió HTTP 200. La apertura del panel de Codex quedó en cola y no se confirmó el renderizado de la interfaz. Sin pruebas del prototipo.

**Limpieza visual:** por indicación del propietario, se retiraron de la vista principal de ST-04 la versión vigente, el resumen de versión y el aviso de datos ilustrativos; el diseño conserva mensajes que aclaran las acciones simuladas. No se ejecutaron pruebas del prototipo ni se integró al sistema. Pendiente: valoración visual del propietario.

**Ajuste posterior:** el propietario pidió retirar las indicaciones de demostración de todos los recorridos y el motivo de la confirmación de horarios, y solicitó recomendaciones sobre el horario de aula. Se ajustó la maqueta; continúa sin conexión y sus cambios no se guardan realmente. La simplificación de aula está pendiente de decisión. El contrato actual exige motivo al reemplazar un horario, por lo que debe reconciliarse antes de la integración. Sin pruebas del prototipo.

**DEC-17 confirmada:** una sola lista de aula por sección y día, sin horas de aula configuradas por el administrador. Registrada en [ADR-15](../docs/adr/ADR-15.md). La pantalla, el contrato y el código aún requieren adaptación; la modalidad de puntualidad continúa pendiente por DP-02. La revisión de ST-04 no está aprobada ni integrada. Sin pruebas de prototipo.

**Adaptación parcial DEC-17:** la maqueta deja configurar horarios solo de ingreso. En los servicios locales se rechaza crear o reemplazar horarios de aula (`dbc3e7e`) y las listas nuevas se materializan e inician sin vincular horarios de aula desde el servicio de aula (`ffe00d4`, `82d537c`) y supervisión (`e1ac741`). Los registros y referencias históricas se conservaron. Se usó una base PostgreSQL temporal aislada y verificaciones enfocadas; no se probaron la maqueta ni la suite global. La modalidad de puntualidad (DP-02), la revisión visual y la integración siguen pendientes.

**Revisión de «Configurar fecha»:** por solicitud del propietario, la maqueta permite elegir una sola fecha, si habrá clases y el alcance: todo el colegio o un turno. Explica el efecto en ingreso y aula antes de confirmar y elimina el acceso a períodos. Los cambios son temporales y las fechas con posibles registros existentes quedan pendientes de revisión. No se realizaron pruebas ni inspección visual del prototipo. El contrato real exige motivo para un cambio de calendario; debe reconciliarse antes de integrar. Pendiente: valoración del propietario, integración y decisión sobre puntualidad de aula (DP-02).

**DEC-18 confirmada:** al cerrar la lista de aula, quienes no tengan registro deben quedar como «No registrado» y no contar como falta. Se actualizó la decisión y el objetivo de cierre; el código actual aún los convierte en ausencia. Quedan pendientes la adaptación de código, contratos, reportes y pruebas, la revisión del tratamiento histórico y la conciliación de documentos relacionados. No se modificaron datos ni código. La puntualidad de aula sigue pendiente por DP-02.

**Instrucción posterior:** el propietario confirmó que en aula no existe tardanza ni falta y pidió adaptar el código. DP-02 queda resuelta; la adaptación secuencial comienza por T-CLA-05. El cierre, las consultas de supervisión y familia, las correcciones y los reportes requieren revisión posterior. No se modifica puerta ni se reclasifican datos históricos automáticamente.

**T-CLA-05 adaptada:** el registro ordinario y manual de presencia no calcula ni admite nueva puntualidad de aula, incluso con horarios históricos. Se conserva la recuperación idempotente de operaciones anteriores. En PostgreSQL temporal aislado: módulo T-CLA-05 12/12 y regresiones seleccionadas T-CLA-04 2/2 y T-CLA-06 2/2; revisión independiente sin bloqueo tras corregir una regresión de replay. Ver [evidencia](evidencias/T-CLA-05.md). El cierre, las correcciones y las consultas siguen pendientes; no se probaron maquetas ni suite global.

**T-CLA-08 adaptada:** el resumen nuevo identifica estudiantes sin registro y conserva replays históricos. Módulo enfocado 12/12 en PostgreSQL temporal; revisión independiente sin bloqueos nuevos. El cierre todavía crea faltas y debe adaptarse en T-CLA-09 antes del uso real. Ver [evidencia](evidencias/T-CLA-08.md).

**T-CLA-09 adaptada:** el cierre manual ya no inserta faltas para estudiantes sin registro y revalida el resumen. En PostgreSQL temporal: módulo enfocado 13/13 y dos regresiones seleccionadas de T-CLA-08; revisión independiente sin bloqueos nuevos. La proyección explícita de «No registrado», correcciones, supervisión, familia y reportes siguen pendientes. Ver [evidencia](evidencias/T-CLA-09.md).

**T-CLA-01 adaptada:** el padrón de una lista cerrada expone «No registrado» para quien no tenga presencia; conserva resultados anteriores y distingue revisión pendiente. En PostgreSQL temporal el módulo pasó 9/9 tras corregir un caso de precedencia identificado en la revisión independiente. Las consultas de supervisión y familia, las correcciones y los reportes aún requieren adaptación. Ver [evidencia](evidencias/T-CLA-01.md).

**T-COR-01 adaptada:** las solicitudes nuevas de aula no admiten falta ni puntualidad; una presencia omitida se solicita como `MISSING_RECORD` y puerta mantiene sus reglas. Módulo enfocado 11/11 en PostgreSQL temporal y revisión independiente sin bloqueos. T-COR-02 sigue pendiente: las solicitudes anteriores aún pueden aplicar resultados incompatibles. Ver [evidencia](evidencias/T-COR-01.md).

**T-COR-02 adaptada:** se puede aprobar presencia omitida sin tardanza; las decisiones históricas incompatibles se rechazan y una justificación sin resultado no crea falta. Módulo enfocado 15/15 y regresión seleccionada T-COR-01 1/1 en PostgreSQL temporal; revisión independiente sin bloqueos nuevos y con riesgos previos registrados. Ver [evidencia](evidencias/T-COR-02.md). Supervisión, familia, reportes y T-COR-03 siguen pendientes.

**T-COR-03 adaptada:** el resumen de aula cuenta «No registrado» por separado y conserva listas abiertas como pendientes. Se corrigió un doble conteo concurrente detectado por revisión independiente; módulo enfocado 12/12 en PostgreSQL temporal. La tasa heredada no representa cobertura; supervisión, familia y reportes siguen pendientes. Ver [evidencia](evidencias/T-COR-03.md).


El propietario solicitó reorganizar «Configurar fecha» en cuatro pasos y mostrar una confirmación breve con check, sonido y desvanecimiento al finalizar. La propuesta separa fecha, clases, alcance y revisión; el aviso de éxito aparece solo cuando el cambio de la maqueta se aplica, y los casos que requieren revisión conservan su estado pendiente. Pendiente de valoración del propietario; no hay persistencia ni integración real. No se ejecutaron pruebas, build, typecheck ni inspección visual del prototipo.


El propietario indicó: «si ya paso una fecha el sistema no debe permitir por nada del mundo configurar esa fecha» y pidió un aviso superpuesto y un check de éxito que se desintegre en partículas. La maqueta bloquea el avance y la confirmación de fechas anteriores a su fecha de referencia ficticia, y presenta el aviso y la animación solicitados. La restricción real del sistema y el reloj del servidor quedan pendientes de implementación y verificación; esta revisión no modifica el backend. No se ejecutaron pruebas, build, typecheck ni inspección visual del prototipo. Pendiente la valoración del propietario.


El propietario pidió que, al intentar configurar desde el calendario una fecha pasada, se muestre directamente un aviso para escoger una fecha desde hoy en adelante, sin abrir primero el formulario. La maqueta presenta ese aviso y devuelve al calendario. Pendiente de valoración; sin pruebas ni inspección visual del prototipo.
Corrección ST-04: el aviso directo de fecha pasada ocupa el ancho del diálogo y centra su contenido; se retiró la tarjeta interior que dejaba espacio vacío. T-UX-04-D sigue REVIEW. Sin pruebas ni inspección visual del prototipo.



ST-04 — confirmación unificada autorizada por «para cualuier accion debe ser asi hazlo»: se creó SuccessFeedback para las confirmaciones exitosas de fecha y horario de ingreso. Presenta check verde flotante sin tarjeta, mensaje específico («Fecha configurada con éxito» / «Horario de ingreso configurado con éxito»), sonido breve y fragmentos de la silueta que caen y giran antes de desaparecer. Los casos pendientes de revisión y los errores no disparan el efecto. El aviso se limpia al terminar o cancelar; respeta movimiento reducido. Se retiró la confirmación rectangular anterior de DateConfigDialog. Comprobación: lectura estructural de componente, callbacks y estilos; sin pruebas, build, typecheck ni navegador por indicación del propietario sobre prototipos. Persistencia e integración real siguen pendientes; T-UX-04-D permanece REVIEW, siguiente acción: valoración visual del propietario de este mismo ID. Risk: none (retroalimentación local de la maqueta).


ST-04 — revisión de la confirmación: el propietario prefirió nuevamente la referencia de check verde animado con confeti, dentro de una ventana pequeña y de aspecto profesional. Se sustituyó la propuesta flotante de fragmentación por un diálogo compacto de 320 px, check verde con dibujo progresivo, confeti discreto, mensaje específico y sonido breve. Es una adaptación SVG local inspirada en la referencia de LottieFiles, no una importación de su archivo. Se conserva el componente común de fecha y horario y los estados pendientes sin éxito. Sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D sigue REVIEW; siguiente paso: valoración del propietario. Risk: none (presentación local de la maqueta).


Aprobación parcial del propietario: «ahora sie sta bien» acepta la confirmación compacta de éxito (check verde, mensaje específico y sonido). Esta aprobación no cierra el diseño completo de ST-04. El propietario propone revisar el calendario con días de clase verdes, feriados diferenciados y menos texto dentro de las fechas, y solicita sugerencias antes de continuar. El calendario no se modificó; T-UX-04-D sigue REVIEW.


ST-04 — calendario: el propietario autorizó «adelante, aplica el calendario peruano de feriados ya». Se aplicó la propuesta de casillas limpias: número centrado, ícono discreto, verde suave para clases, ámbar para feriados nacionales, gris para fechas sin clases y borde carmín de selección sin sustituir el color del estado. Los cambios parciales y los conflictos conservan señales propias y el detalle de puerta/aula. Se conservaron los encabezados de los días, la navegación de teclado y los nombres accesibles; se retiraron los rótulos repetidos dentro de las casillas. El nombre del feriado aparece en el detalle lateral y en la ayuda de la fecha.

El conjunto local incluye los 16 feriados nacionales de 2026: 01/01, 02/04, 03/04, 01/05, 07/06, 29/06, 23/07, 28/07, 29/07, 06/08, 30/08, 08/10, 01/11, 08/12, 09/12 y 25/12. No se incluyeron automáticamente días no laborables compensables ni feriados regionales. Fuentes verificadas: [El Peruano: calendario desde mayo](https://www.elperuano.pe/noticia/294486-feriados-2026-en-peru-habra-fin-de-semana-largo-por-el-dia-del-trabajo-en-mayo), [Semana Santa 2026](https://elperuano.pe/noticia/291141-semana-santa-2026-en-peru-cuando-sera-el-proximo-fin-de-semana-largo) y [Año Nuevo 2026](https://elperuano.pe/noticia/286039-fin-de-semana-largo-el-2-de-enero-del-2026-sera-dia-no-laborable).

Archivos: `Calendar.tsx`, `DateDetail.tsx` y `lib/model.ts` dentro de `design/ST-04/figma-preview/src`. Verificación: cotejo documental de fechas y lectura estructural del código; sin pruebas, build, typecheck ni inspección visual del prototipo por indicación del propietario. No hay cambios en persistencia o backend. T-UX-04-D sigue REVIEW, pendiente de valoración visual de esta revisión. Risk: none (presentación y datos locales de la maqueta).


ST-04 — aclaración del calendario: el propietario pidió mostrar el nombre del feriado o el motivo dentro de la fecha y explicar «Cambio especial». Las fechas excepcionales ahora presentan ese nombre o motivo (máximo dos líneas visibles; detalle completo accesible y en el panel lateral), sin repetir rótulos en los días ordinarios. Los cambios que afectan solo un calendario incluyen «Solo ingreso» o «Solo aula». La leyenda se renombró a «Solo ingreso o aula · el otro mantiene su calendario», para explicar la independencia de ambos. Se ajustó la altura de casillas para esos textos y se acortó la ayuda nativa al motivo. Lectura estructural realizada; sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D permanece REVIEW, pendiente de valoración del propietario. Risk: none (contenido y presentación de la maqueta).


ST-04 — el propietario ordenó «quita eso de «Cambio especial» eliminalo». Se retiró de la leyenda la categoría que se había renombrado a «Solo ingreso o aula» y se eliminaron los ejemplos sintéticos de cambios parciales (8, 21, 22 y 27 de mayo) y sus referencias en el historial ilustrativo. La leyenda conserva con clases, feriado y sin clases. Esto solo ajusta la maqueta: no cambia reglas de independencia entre ingreso/aula, backend ni datos históricos reales. Lectura estructural realizada; sin pruebas, build, typecheck ni inspección visual. T-UX-04-D sigue REVIEW. Risk: none.


ST-04 — simplificación del detalle autorizada con «adelante»: DateDetail conserva fecha, año/nivel/turno, estado del día, nombre del feriado o motivo y horario de ingreso. Se retiraron las dos columnas de explicaciones, el bloque obsoleto de puntualidad de aula, los párrafos de funcionamiento y el pie sobre independencia. Las fechas anteriores a la referencia muestran «Solo consulta» y no presentan acciones de configuración o resolución; las actuales y futuras conservan la acción correspondiente. Los conflictos siguen visibles con un aviso breve. El flujo de configuración mantiene su revisión de impacto y los bloqueos existentes. Verificación: lectura estructural de estados, acciones y contenido; sin pruebas, build, typecheck ni inspección visual del prototipo por indicación del propietario. No se modificaron backend ni datos persistidos. T-UX-04-D permanece REVIEW; próximo paso: valoración del propietario. Risk: none.


ST-04 — nueva composición lateral autorizada con «aplicalo aver»: se aplicó la combinación recomendada de fecha visual, horario de ingreso en tres hitos y agenda de hasta tres próximos feriados o suspensiones. App.tsx separa calendario y panel en superficies con altura propia. DateDetail muestra el número del día destacado, conserva el estado/motivo y «Solo consulta» para fechas pasadas; los hitos de ingreso usan las horas disponibles o guiones. «Configurar horario» solo aparece sin horario y para fechas permitidas; abre el formulario con vigencia desde la fecha seleccionada. La agenda usa el nivel/turno y cambios locales vigentes, parte de la fecha seleccionada o de referencia (la posterior), omite fines de semana ordinarios y permite seleccionar cada fecha en el calendario. No se agregó contador mensual. Sin datos inventados ni nuevas dependencias. Verificación: lectura estructural de datos, callbacks, estado vacío y bloqueo de acciones en fechas pasadas; sin pruebas, build, typecheck ni inspección visual del prototipo por instrucción del propietario. T-UX-04-D sigue REVIEW; próximo paso: valoración visual del propietario. Risk: none (composición y navegación de la maqueta local).


ST-04 — el propietario pidió mostrar la hora configurada actualmente para mañana y tarde. La sección «Horarios vigentes de ingreso» presenta simultáneamente Primaria · Mañana y Secundaria · Tarde, con apertura, tardanza y cierre cuando existen, o un único estado sin horario por turno. La lectura usa scheduleAt con la fecha de referencia de la maqueta (visible en el encabezado), independientemente de la fecha y turno seleccionados en el calendario. Las configuraciones futuras se identifican como programadas y no se muestran como vigentes; cada turno abre su propio formulario, con la guarda de sesión existente. Se retiró la presentación extensa y sus explicaciones repetidas. Lectura estructural de filtros de vigencia y callback por turno; sin pruebas, build, typecheck ni inspección visual del prototipo. Backend y persistencia sin cambios; T-UX-04-D sigue REVIEW. Risk: none.


ST-04 — el propietario confirmó que todos los avisos flotantes del tipo «Se canceló la configuración» deben desaparecer solos con desvanecimiento. Toast ahora controla su cierre: inicia la salida a los 5,7 segundos y desvanece durante 300 ms; el cierre manual usa el mismo efecto. Pausa la cuenta mientras el aviso tiene el puntero o foco, y limpia temporizadores al desmontar. Se retiró el temporizador abrupto de App y se estabilizó el callback. Alcance: todos los avisos que usan Toast, sin alterar los diálogos de confirmación o bloqueo. Verificación: lectura estructural de estados y limpieza; sin pruebas, build, typecheck ni inspección visual del prototipo. T-UX-04-D sigue REVIEW, pendiente de valoración del propietario. Risk: none.


2026-11-07 — El propietario indicó «ahora ntegralo»: queda aprobada la revisión vigente de escritorio para integración. Referencia final en design/ST-04/revision-aprobada.md y seguimiento en odd/tasks/st-04-horarios-integrados.md, con los mismos IDs D/I. T-UX-04-D conserva REVIEW hasta su cierre versionado; T-UX-04-I no inicia cambios de código mientras se resuelve la contradicción del motivo: formularios aprobados sin campo frente a contratos que exigen motivo de al menos diez caracteres. No se modificaron servicios, datos, configuración de seguridad ni estado de RDD.

2026-11-07 — Cierre T-UX-04-D: aprobación explícita de la revisión vigente y referencia final registrada. Se versiona el prototipo con archivos fuente/configuración explícitos, sin dependencias instaladas, tiendas ni cachés. La instrucción posterior hace autoritativo el frontend aprobado para el alcance de ST-04 y elimina el campo obligatorio de motivo de la integración; auditoría factual y garantías técnicas se conservan. T-UX-04-I será la siguiente tarea, de forma secuencial.

2026-11-07 — T-UX-04-I en REVIEW: calendario y horarios integrados en `7ab2626` con datos reales, vista previa y confirmación transaccional. Pruebas enfocadas, tipos y verificación independiente registrados en [evidencia](evidencias/T-UX-04-I.md). Pendiente: valoración visual del propietario de la implementación de escritorio y su navegación con teclado. No avanzar a otra tarea hasta resolver esta revisión; móvil sigue postergado.

2026-11-07 — T-UX-04-I: corregidos en `bf360b8` los íconos repetidos del menú lateral según las referencias aprobadas; pruebas enfocadas y verificación independiente registradas en la evidencia. Sigue pendiente la valoración visual del propietario.

2026-11-07 — T-UX-04-I: en `a308655` se agruparon accesos bajo cinco opciones; el propietario rechazó después los submenús inferidos de Asistencia y Estudiantes. Se conservan la evidencia y las pruebas de esa versión como historia.

2026-11-07 — T-UX-04-I: corregido en `f33b56c` el lateral según ST-03/ST-04; solo Configuración muestra Horarios y calendario como submenú. Asistencia y Estudiantes se presentan como secciones aún no habilitadas. Pruebas enfocadas y verificación independiente registradas en la evidencia. Pendiente la valoración visual y de teclado real del propietario.

2026-11-07 — T-UX-04-I: restauradas en `3fe249f` las tarjetas y los diálogos aprobados, el calendario limpio y la confirmación compacta tras el guardado; pruebas enfocadas e inspección independiente registradas en [evidencia](evidencias/T-UX-04-I.md). Sigue en REVIEW: pendiente valoración visual y teclado real del propietario.

2026-11-07 — T-UX-04-I: el propietario aprobó la implementación con «YA LO REVISE ESTA OK». Queda pendiente la comprobación de teclado real antes del cierre; no se infiere que el propietario la haya realizado.

2026-11-08 — T-UX-04-I: cerrada por aprobación explícita del propietario («OLVIDALO Y APRUEBALO TODO, GASTAS TOKENS DEMASIADO»). No se ejecutó la prueba de teclado real; el sonido en navegador tampoco se comprobó y móvil sigue postergado. Próxima tarea elegible: T-UX-05-D.

2026-11-08 — T-UX-05-D en REVIEW: prototipo ST-05 de estudiantes y fotografía preparado con datos ficticios; pendiente de aprobación del propietario. No iniciar la integración antes de esa aprobación. Por indicación del propietario, no correr pruebas de prototipos; se registran en la evidencia las comprobaciones anteriores a esa indicación.

2026-11-08 — T-UX-05-D aprobada por el propietario con «APRBADO IMPLEMENTALO». Se cierra el diseño y sigue T-UX-05-I, respetando los filtros y la referencia aprobados.

2026-11-08 — T-UX-05-I en REVIEW: estudiantes y fotografía integrados en `8dc2b17` con filtros DNI/turno, permisos, idempotencia y protección de fotos; pruebas enfocadas y verificación independiente registradas en la evidencia. Pendiente la valoración visual de la implementación; no avanzar a otra tarea hasta resolverla.

2026-11-23 — El propietario aprobó la pantalla integrada («auebo pantalla 5»). Queda pendiente la comprobación con teclado real para cerrar T-UX-05-I.

2026-11-23 — Por solicitud directa del propietario se preparó la [revisión 01 de ST-06](../design/ST-06/revision-01.md). T-UX-06-D queda REVIEW para su valoración. T-UX-05-I conserva la comprobación de teclado pendiente y T-UX-06-I sigue PENDING.

2026-11-23 — DEC-19 redefine ST-06 como [Padrón de estudiantes, revisión 02](../design/ST-06/revision-02.md). Se actualizó el alcance, los criterios y el brief. La desactivación se realiza en la ficha existente; la importación del padrón y su contrato quedan para las tareas de implementación.

2026-11-23 — T-UX-05-I cerrada (`DONE`, `a4f6aa8`) por instrucción explícita del propietario («1 cierralo, eso de pruebas de teclado ya no debe haber para mas adelante»); no se ejecutó prueba manual de teclado real y se retira ese requisito para futuras integraciones de pantallas.

2026-11-23 — T-UX-06-D aprobada y cerrada (`DONE`, `c79917f`) por aprobación explícita del propietario («lo apruebo adelante lo que sigue») sobre [ST-06 revisión 02](../design/ST-06/revision-02.md).

2026-11-23 — T-STU-03 adaptada a DEC-19 y cerrada (`DONE`, `e94ea7f`): migración `047_enrollment_roster_integrity.sql`, consulta del padrón (`listRoster`), exclusión de desactivados y conservación de vigencias futuras en puerta y aula, protección contra cambios silenciosos sobre padrones fijados y autorización por objeto; 16/16 pruebas `T-STU-03`, 22/22 regresiones, `typecheck` y verificación independiente PASS ([evidencia](evidencias/T-STU-03.md)).

2026-11-23 — T-UX-06-I cerrada (`DONE`, `7faafe1`) por aprobación explícita del propietario («apruealo ya la pantalla 6») sobre la integración `7384cf2` ([evidencia](evidencias/T-UX-06-I.md)).

2026-11-23 — T-UX-07-D aprobada y cerrada (`DONE`, `3d0c0e0`) por aprobación explícita del propietario («me gusta integralo») sobre [ST-07 revisión 01](../design/ST-07/revision-01.md) ([evidencia](evidencias/T-UX-07-D.md)). Siguiente tarea elegible por dependencias antes de `T-UX-07-I`: `T-STU-04` (vista previa del padrón integrado DEC-19).

2026-11-23 — T-STU-04 adaptada a DEC-19 y cerrada (`DONE`, `cd3e555`): migración `048_roster_import_dec19.sql`, parser seguro CSV/XLSX (`spreadsheet_parser.ts`), `previewRosterImport` con mapeo de columnas, clasificación `CREATE`/`MATCH`/`DIFF`/`REJECT`, totales por sección y protección de padrones fijados; 13/13 pruebas `T-STU-04`, 7/7 regresión `T-STU-05`, `typecheck` y verificación independiente de seguridad PASS ([evidencia](evidencias/T-STU-04.md)).

2026-11-23 — T-STU-05 adaptada a DEC-19 y cerrada (`DONE`, `7868334`): `commitImport` atómico e idempotente para `ROSTER` con bloqueos `FOR UPDATE` + `pg_advisory_xact_lock` ordenados, revalidación de rol `ADMIN`, año cerrado, unicidad de documento y padrones fijados, selección parcial validada y conservación de ausentes; 11/11 pruebas `T-STU-05`, 13/13 regresión `T-STU-04`, `typecheck` y verificación independiente de concurrencia PASS ([evidencia](evidencias/T-STU-05.md)).

2026-11-23 — T-UX-07-I en `REVIEW`: frontera `/api/v1/imports/{inspect,preview,[id],[id]/commit}` y vista aprobada ST-07 integradas en `/workspace → Estudiantes → Padrón de estudiantes → Importar padrón` conservando el menú lateral de cinco secciones ([evidencia](evidencias/T-UX-07-I.md)). Verificación backend (`import-http.test.ts` 4/4 PASS), sintaxis JS, `typecheck` y revisión independiente de seguridad/XSS PASS; sin pruebas de frontend ni teclado manual por instrucción del propietario.

2026-11-23 — T-UX-07-I cerrada (`DONE`, `14393a9`) por aprobación explícita del propietario («aprobada») sobre la integración `0434f16` ([evidencia](evidencias/T-UX-07-I.md)). Vertical completa del Padrón (`ST-05` + `ST-06` + `ST-07` + `T-STU-03`/`04`/`05`) terminada.

2026-11-23 — T-STU-06 adaptada a DEC-19 y cerrada (`DONE`): `closeYear` con `expectedVersion`, bloqueo `FOR UPDATE`, cuenta `ADMIN` activa revalidada dentro de la transacción, conservación de consulta histórica, bloqueo de escrituras de configuración/padrón en año cerrado e incorporación del año nuevo vía importación `ROSTER`; 11/11 pruebas `T-STU-06`, `typecheck` y verificación independiente PASS ([evidencia](evidencias/T-STU-06.md)). Todo el backend de Fase 1 queda al 100 % `DONE`.

2026-11-24 — `T-UX-12-I` cerrada directamente en `DONE` (Pantalla 1 de 6 `DEC-20`: Control de puerta unificado `ST-12+13+14`): migración `049_attendance_channel_toggles.sql` (`gate_enabled`/`class_enabled` + `CHECK`, ensayada `down`/`up`), `GateService` endurecido (`resolveGateScope` por `schoolId`, bloqueos `FOR SHARE`/`FOR UPDATE` anti-TOCTOU, idempotencia atómica en `confirmGate`, foto privada saneada sin EXIF), 14 endpoints `/api/v1/gate/*`, `WorkspaceService` con propagación de canales y consola `SchoolGate` integrada en `/workspace`. 74/74 pruebas enfocadas de backend (`gate-http` 6, `gate-gat-01..07` 62, `workspace-context` 6), `typecheck`, `node --check` y verificación independiente de seguridad Pasada 2 `PASS` ([evidencia](evidencias/T-UX-12-I.md)). Próxima tarea elegible (Pantalla 2 de 6 `DEC-20`): `T-UX-15-D` (Aula unificada `ST-15`..`ST-19`).

2026-11-25 — `T-UX-08-D` aprobada (`DONE`, `93d5cfd`) y `T-UX-08-I` cerrada directamente en `DONE` (Pantalla 3 de 6 `DEC-20`: Personal del colegio + `DEC-22` / `ADR-19`): migración `050_staff_invitation_names.sql` (ensayada `down`/`up`), backend `DEC-22` en `WorkspaceService` y `AuthService` (operación diaria automática para `CONTROL_STAFF` y `TEACHER` activos sin `scope_grants` ni tutorías, blindaje cross-school account takeover, ≥1 `ADMIN` activo y separación `GUARDIAN`), 4 endpoints `/api/v1/staff/*` con MFA/CSRF/idempotencia sin persistir tokens crudos, e integración en `/workspace → Configuración → Personal del colegio`. 66/66 pruebas enfocadas de backend (10/10 archivos), `typecheck`, `node --check` y verificación independiente de seguridad Pass 3 `PASS` ([evidencia](evidencias/T-UX-08-I.md)). Próxima tarea elegible (Pantalla 4 de 6 `DEC-20`): `T-UX-10-D` (Apoderados y vínculos `ST-10`).

2026-11-25 — `DEC-23` ([ADR-20](../docs/adr/ADR-20.md)) registrada y `T-UX-10-D` en `REVIEW` (Pantalla 4 de 6 `DEC-20`: Apoderados y vínculos híbrido — volantes QR familiares por salón estilo ClassDojo + importación Excel con agrupación de hermanos + Portal Familiar `ST-26` 100 % solo lectura + ruta Fase 2: 1.° Telegram, 2.° PWA instalable, futuro WhatsApp): prototipo Revisión 01 en `public/design/st-10/`, brief [`design/ST-10/revision-01.md`](../design/ST-10/revision-01.md), seguimiento [`odd/tasks/st-10-apoderados-hibrido.md`](../odd/tasks/st-10-apoderados-hibrido.md) y [evidencia](evidencias/T-UX-10-D.md). Pendiente aprobación explícita del propietario antes de iniciar `T-UX-10-I`.

2026-11-25 — `T-UX-10-D` aprobada (`DONE`) y `T-UX-10-I` cerrada en `DONE` (Pantalla 4 de 6 `DEC-20` + `DEC-23`): migración `051_family_hybrid_access.sql`, backend híbrido de familias/volantes QR/importación Excel con mapeo de columnas/edición de contacto/invalidación de códigos pendientes (`/api/v1/families/*`, `/api/v1/family-access/*`) e integración en `/workspace → Estudiantes → Apoderados y vínculos` ([evidencia](evidencias/T-UX-10-I.md)).

2026-11-25 — `T-UX-23-D` aprobada (`DONE`, `35aaf7d`) y `T-UX-23-I` cerrada en `DONE` (`38d769a`, `dd30a54`; Pantalla 5 de 6 `DEC-20`: Supervisión y reportes `ST-21+23+24+25`): dashboard consolidado, discrepancias, correcciones y exportaciones Excel/PDF en `/workspace` + `/api/v1/supervision/dashboard` + `/api/v1/exports/*` ([evidencia](evidencias/T-UX-23-I.md)).

2026-11-26 — `T-UX-26-D` aprobada (`DONE`, `e82ac2f`, Revisión 04) y `T-UX-26-I` cerrada en `DONE` (`7dd84f9`; Pantalla 6 de 6 `DEC-20` + `DEC-23`: Portal familiar en solo lectura): `/api/v1/portal/profile`, `/api/v1/portal/students/[id]/overview` y `public/workspace/portal.{css,js}` con cierre de sesión lateral, meses/resumen dinámicos y vista fiel de Mis datos; 8/8 pruebas nuevas, 28/28 regresiones `T-POR-02..04`, `typecheck` y `verify` Pass 2 `PASS` ([evidencia](evidencias/T-UX-26-I.md)). Quedan completadas las 6 pantallas consolidadas de Fase 1 bajo `DEC-20`.

2026-11-26 — `T-REL-01` (Auditoría final de cobertura e integración de Fase 1) ejecutada y cerrada en `DONE` ([evidencia](evidencias/T-REL-01.md)): 51/51 migraciones PostgreSQL aplicadas, `tsc --noEmit` 0 errores, `next build` EXIT 0 (95 rutas), `tools/validar_documentacion.py` 0 errores, 115/115 archivos de backend/contratos/integración (`950` casos distintos, excluidos los 15 archivos de frontend por regla del propietario del 2026-11-23) en `PASS`, 91/91 rutas `/api/v1/*` auditadas con 3 correcciones de hardening auth/MFA y 1 corrección real `DEC-18` en `SupervisionService.detectDiscrepancies`, cero llamadas externas de asistencia verificadas y trazabilidad sincronizada (`control/estado_implementacion.md`, `control/aprobaciones_stitch.md`, `docs/22_matriz_de_trazabilidad.md`). Se preservan visiblemente en `REVIEW` `T-UX-01-I`, `T-UX-02-I` y `T-UX-03-I`, y en `PENDING` `T-REL-02`, `T-REL-03` y `T-F2-01..05`. Próximo paso recomendado: simulación integral con dataset sintético realista y revisión visual UX de los 4 roles antes del piloto institucional (`T-REL-02`).

2026-11-27 — Punto de continuación (Rediseño React/Next.js Flagship de `/workspace` sobre simulación local con 60 estudiantes, 6 secciones y 184 días lectivos): completadas y comiteadas `E1` (`b3d84e5`, `5344234`, modo luminoso vidrio suave + barra lateral borgoña + Panel Institucional del Administrador aprobado en vivo por el propietario) y `E2` (`e9812f4`, eliminación total de la tarjeta «Abrir módulo operativo», integración en vivo de todos los módulos reales dentro del cascarón vidrio suave en los 4 roles vía `WorkspaceModuleHost.tsx` + pantalla nativa React `StudentsScreen.tsx` + etiquetas limpias `1.° Grado · A` + búsqueda `Ctrl+K` corregida en `/api/v1/students`). Seguimiento en [`odd/tasks/rediseno-react-flagship.md`](../odd/tasks/rediseno-react-flagship.md). Próximo punto exacto al retomar: validar en vivo el estado actual (`F5` en `http://localhost:3000/workspace`) y continuar con `E3` (migración nativa React de Estructura escolar, Horarios y calendario, Personal del colegio y Supervisión/Reportes), seguido de `E4` (Puerta con sonido contextual), `E5` (Aula docente con sonido contextual) y `E6` (Portal familiar + retiro de `public/workspace/` y `workspace-legacy`).

2026-11-30 — Revisión Figma de `T-UX-23-I` integrada en `/workspace → Reportes`, con vistas independientes de Puerta y Aula, consulta de jornadas lectivas y listados con sus horas registradas. Backend enfocado, tipado y verificación independiente de seguridad PASS. El siguiente paso en ST-23 es el nuevo flujo de exportación PDF cuando el propietario lo autorice. [Evidencia](evidencias/T-UX-23-I.md).

2026-11-30 — Ventana Exportar de `T-UX-23-I` autorizada e integrada en `/workspace → Reportes`. Los cuatro alcances cuentan con vista previa de datos, PDF, Excel `.xlsx` y confirmación de archivo. Migración `052_report_xlsx_format` aplicada localmente. Backend enfocado, tipos y verificación independiente de seguridad PASS. [Evidencia](evidencias/T-UX-23-I.md).

2026-11-30 — Revisión PDF A4 de `T-UX-23-I` cerrada (`DONE`, `a4a3ed5`) en `/workspace → Reportes → Exportar`. Colegio, turno, grado o sección y estudiante admiten períodos y controles configurables. Dirección puede generar las fichas individuales de toda una sección en ZIP. Migración `053_scoped_report_archives` aplicada y comprobada en la base local de la app. Pruebas HTTP y PostgreSQL enfocadas, tipado y verificación independiente PASS. Siguiente comprobación de ST-23 en la simulación integral de Fase 1. [Evidencia](evidencias/T-UX-23-I.md).

2026-11-30 — `T-UX-03-D` revisión 03 aprobada (`DONE`) dentro de E3. El propietario autorizó integrar Estructura escolar con la barra lateral actual, los cambios superpuestos con check al guardar y el resaltado de filas. Sigue `T-UX-03-I`. [Revisión en Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM?node-id=183-129) · [Evidencia](evidencias/T-UX-03-D.md).

2026-11-30 — `T-UX-03-I` revisión 03 cerrada (`DONE`, `e56e367`). Estructura escolar usa React dentro del panel actual de Administración. Secciones y catálogos consultan las rutas reales. Los cambios se abren en un panel superpuesto con revisión y check de guardado confirmado. Las filas resaltan con puntero y foco. Pruebas HTTP enfocadas, tipado y verificación independiente PASS. E3 continúa con Horarios y calendario. [Evidencia](evidencias/T-UX-03-I.md).

2026-12-03 — T-UX-10-I actualizado para alta exclusivamente con el volante familiar. Se retiraron las acciones de alta por Excel y manuales de Dirección. Se centraron los diálogos de Familias. Cuatro casos nuevos de rechazo HTTP y seis regresiones pasaron, junto con el tipado y la revisión de sintaxis. La prueba del propietario confirmó la vinculación de un apoderado de 5.º A. Continúa la simulación local de Puerta y Portal familiar. [Evidencia](evidencias/T-UX-10-I.md).
