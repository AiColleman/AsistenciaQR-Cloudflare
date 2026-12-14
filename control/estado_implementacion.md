# Estado de implementación

2026-12-14 — T-OPS-07.2 pausada a pedido del propietario. La exportación PostgreSQL y el snapshot se ensayaron con datos sintéticos; el inventario R2 quedó recién escrito, sin prueba GREEN ni verificación independiente. No se han implementado ni activado respaldos automáticos; continuar según [bitácora](../odd/tasks/t-ops-07-cloudflare-backup.md).

2026-12-14 — T-OPS-07, respaldo Cloudflare en curso: el servicio previo usa almacenamiento simulado y no acredita recuperación completa de Neon y R2. T-OPS-07.1 incorpora un archivo cifrado autenticado para datos sintéticos, aún sin integración ni activación. Prueba enfocada 4/4, typecheck y verificación independiente PASS. Procesamiento acotado, exportación real, objetos R2, retención y restauración aislada permanecen pendientes. [Bitácora](../odd/tasks/t-ops-07-cloudflare-backup.md).

2026-12-14 — T-OPS-07.2 en curso: se añadieron límites de tamaño al archivo local y la prueba enfocada pasó 6/6. Verificación independiente detectó un límite de serialización incorrecto, corregido y verificado. Los límites no implementan fragmentación ni conectan Neon o R2. Pendientes snapshot coherente, copiado incremental y recuperación.

2026-12-07 — Demo Cloudflare 7.3 preparada, aún sin activar: el propietario autorizó cf solo dentro de GitHub Actions. El paso de despliegue espera al CI y comprueba el paquete y los recursos de la demo; queda apagado por variable. Build y comprobaciones adversariales independientes PASS tras corregir el guard. Pendiente crear/configurar un token de despliegue dedicado, ejecutar el primer CD y verificar los 18 bindings, dominio, cola, cron e integraciones. El complemento no permite seleccionar Workers Scripts Write para crear el token. [Guía](../docs/cloudflare-cd.md) y [evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 7.3 en investigación: el Worker no tiene Workers Builds conectado. Un despliegue automático por push no espera por sí mismo al CI; el formato de compilación actual exige cf deploy, mientras el propietario pidió usar el complemento sin CLI. Ningún recurso remoto ni secreto fue modificado. Pendiente resolver el mecanismo de despliegue y verificar conservación de recursos y secretos. CI 7.2 sigue operativo. [Evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 7.2 `DONE`: después de que el propietario habilitara Actions, el push c66f629 inició automáticamente Cloudflare CI. Ejecución 47969489248 aprobada en Ubuntu 24.04/Node 24.22.3: instalación limpia, tipos de rutas, TypeScript, 25 archivos/174 pruebas de backend, build del Worker y política de caché. Verificación remota independiente PASS; permisos de lectura conservados y sin despliegue. Siguiente tarea: 7.3 CD. [Ejecución](https://github.com/JOSECHOCCE/AsistenciaQR-Cloudflare/actions/runs/47969489248) y [evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 7.2 preparada en commit 2bdaad3: CI propio con tipos de rutas, TypeScript, contratos de backend, adaptadores de Cloudflare y compilación del Worker. Retirada la publicación ARM64 heredada. Pasaron 25 archivos/174 pruebas de backend; verificación independiente de instalación limpia, tipos, build y política de caché PASS. GitHub reconoce el workflow activo y el commit, pero no creó ninguna ejecución de Actions. El complemento no expone la consulta de permisos de Actions; falta revisar esa configuración con el propietario y observar una ejecución remota exitosa. No marcar 7.2 DONE ni avanzar a 7.3. [Evidencia](../odd/tasks/cloudflare-demo.md) y [guía de CI](../docs/cloudflare-ci.md).

2026-12-07 — Demo Cloudflare 7.1 `DONE`: escudo público con caché de un día, CSS sin versión de cinco minutos y CSS versionado de un año. Cloudflare devuelve HIT para los tres casos; login, API y fotos privadas conservan private,no-store y su autorización. Versión a3b9d00bcf614f1e821bd51a534057cb, sin cambios al código del Worker, datos, secretos ni integraciones. Verificación HTTP independiente PASS. Siguiente: 7.2 CI; Telegram queda configurado con su prueba real diferida por el propietario. [Evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 6.3, activación remota verificada: bot exclusivo `@controlaistenciacloudflare_bot`, webhook HTTPS protegido y secretos de Worker configurados. Versión `c817d1564355494dbea24ca108b176cc` al 100%; Brevo y cron conservados, verificación independiente PASS. Portal del apoderado ficticio habilitado; enlace emitido con HTTP 201. Pendiente que el propietario pulse Iniciar para vincular su chat y comprobar un aviso real, QR duplicado y revocación. No marcar 6.3 DONE ni avanzar a tarea 7 todavía. [Evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 6.3: adaptación de Telegram implementada y verificada en local. Webhook privado con deduplicación transaccional, envío en segundo plano después de confirmar Puerta y reintentos por cron independientes de Brevo. Pasaron 22 pruebas enfocadas iniciales, dos de PostgreSQL aislado, la prueba de plazo de envío y el tipado. Verificación independiente y build final PASS tras corregir la conexión a waitUntil. Sin publicación ni envíos de Telegram. El propietario creó otro bot; falta guardar su token en TELEGRAM_BOT_TOKEN de .dev.vars para activar y probar el recorrido. Mantener 6.3 pendiente y no avanzar a tarea 7. [Evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 6.2 `DONE`: Brevo HTTPS activo en el Worker, con secretos propios y ejecución cada minuto. Invitación emitida por la app tras MFA del administrador ficticio: un trabajo, estado SENT, un intento y payload cifrado retirado. Brevo confirmó entrega al buzón autorizado a las 18:42:17 de Perú. Versión publicada `0ba1a33ffa0e487ea0c39907d3223486`; verificación independiente local y remota PASS, 41 pruebas enfocadas, tipado y build aprobados. SMTP conservado. No se consumió el enlace de invitación durante este ensayo. Siguiente tarea elegible: 6.3 Telegram, aún pendiente. [Evidencia](../odd/tasks/cloudflare-demo.md).

2026-12-07 — Demo Cloudflare 6.1 `DONE`: https://demo.controldeasistenciampb.art/login asociado a `asistencia-escolar-v3` mediante el complemento. APP_URL remoto, configuración local y seeder actualizados. HTTPS y sesión sintética verificados; 16 pruebas de origen y typecheck aprobados; verificación independiente TLS/bindings PASS. Siguiente: 6.2 Brevo. [Evidencia](../odd/tasks/cloudflare-demo.md).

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

2026-11-30 — El propietario confirmó «ENTONCES ELIMINA ESTRUCTURA ESCOLAR». Se retiró la pantalla de la navegación, la búsqueda y el espacio legado. Dirección abre `Horarios y calendario → Administrar años` para crear el año lectivo antes de importar el padrón. Cambio local verificado con tipado, 9 pruebas HTTP del módulo, sintaxis de JavaScript y revisión independiente de fuente. E3 continúa con Horarios y calendario. [Evidencia](evidencias/T-UX-03-I.md).

2026-11-30 — E3 · ST-04 en revisión de diseño. La [propuesta en Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=210-123) conserva la barra de Administración y presenta ambos horarios, el calendario con detalle por día y el acceso a Administrar años. La configuración propone datos y revisión en dos pasos. Cumple el patrón de diálogo centrado con fondo desenfocado y check de guardado. La revisión estructural en Figma confirmó tipografía, grilla, centrado y conexiones. Fechas y horarios ilustrativos. Aprobación del propietario pendiente para iniciar la integración de esta propuesta.

2026-12-01 — ST-04 · Calendario ajustado en el mismo [marco de Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=210-123). Se usaron referencias de Event Calendar y Calendar with Event Indicators de 21st para una grilla continua con fines de semana diferenciados y excepciones rotuladas. El detalle reúne fecha, horario de ingreso y configuración. La lectura estructural verificó 35 celdas, etiquetas y el enlace al diálogo correspondiente. Propuesta pendiente de aprobación.

2026-12-01 — ST-04 · Los días con clases usan verde, los feriados dorado, los sábados y domingos gris azulado y los días sin clases rosa. La celda y la agenda muestran el nombre del feriado. Se comprobó en Figma que Jueves Santo y Viernes Santo caben en las celdas de marzo de 2027 y que el nombre es editable como propiedad del componente.

2026-12-01 — `T-UX-04-I` revisión React de E3 cerrada (`DONE`, `06b5db1`) tras «integralo al sistema». Horarios y calendario de Administración usa los datos del servidor, con feriados nacionales de 2027 por nombre, revisión del impacto y confirmación del guardado. Administrar años abre el calendario del año elegido. Pasaron 8 pruebas enfocadas, tipado y verificación independiente de código. E3 continúa con Personal del colegio cuando el propietario lo autorice. [Evidencia](evidencias/T-UX-04-I.md).

2026-12-01 — `T-UX-08-D` revisión de E3 en `REVIEW`. El propietario autorizó «adelante haz el prototipo». El [prototipo navegable en Figma](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=226%3A122&node-id=226-549&starting-point-node-id=226%3A549) presenta el directorio con invitaciones y filtros por rol y estado, fichas centradas y recorridos de invitación, edición de roles, suspensión y reactivación. Operación del día muestra el acceso automático según DEC-22. Se verificaron la estructura, el punto inicial, el centrado de diálogos y el contenido de los filtros con datos de ejemplo. Pendiente la aprobación de esta revisión antes de integrar.

2026-12-01 — `T-UX-08-D` revisión de E3 aprobada con «integralo». `T-UX-08-I` cerrada (`DONE`, `20538ea`). Personal del colegio usa React con la API real en Administración, con filtros de cuentas e invitaciones, fichas y cambios centrados, y check después de la confirmación. La integración conserva el enlace de activación ante una falla de recarga y mantiene la clave de la operación si el resultado se desconoce. 5/5 pruebas HTTP de regresión, tipado y verificación independiente PASS. Punto de continuación del rediseño: E5, Aula docente. [Evidencia](evidencias/T-UX-08-I.md).

2026-12-01 — Revisión de Inicio de Administración en `REVIEW`. El propietario pidió priorizar Puerta y autorizó el prototipo con «haber haz el prototipo». En [Figma](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=233%3A122&node-id=235-357&starting-point-node-id=235%3A357) se conserva el marco de Administración y se muestran el horario, el avance de Puerta, dos estados de ejemplo del turno y una viñeta 2D de la portería. Se comprobó la conexión entre ambos turnos, el enlace a Control de puerta y las variables de resaltado y despliegue de las 11 filas por grado. Las cifras, horarios y estudiantes son de ejemplo. Punto de continuación: revisión y aprobación del prototipo por el propietario antes de integrar.

2026-12-01 — Ajuste de la misma revisión de Inicio en Figma. Los nombres se ubican junto a la sección y el panel de detalle pasó de 242 a 104 px en ambos turnos. Se verificó la primera fila desplegada y se restauró el estado inicial. Control de puerta usa el icono Lucide `LogIn` en el menú y el botón, y la viñeta muestra un portón abierto con lector QR. El mismo prototipo queda en `REVIEW`.

2026-12-01 — Inicio de Administración, revisión E1, aprobada con «perfecto integralo» e integrada en `ca9e42e`. Usa los horarios y estados del servidor, nombres junto a su sección e ilustración de Figma. Se conserva el análisis histórico en Reportes → Análisis de Puerta. Pasaron dos pruebas nuevas y cuatro regresiones de Supervisión, el tipado y la revisión independiente. La revisión visual corresponde a la simulación general. Punto de continuación solicitado por el propietario: rol Control de puerta. [Evidencia E1](../odd/tasks/rediseno-react-flagship.md).

2026-12-01 — Propuesta de revisión del rol Control de puerta en `REVIEW` tras «entonces 2d diseñalo en figma recuerda usar 21st». El [prototipo de Figma](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=256%3A122&node-id=257-392&starting-point-node-id=257%3A392) tiene una opción de menú, un carné y lector 2D en espera, dos verificaciones consecutivas, un carné repetido y cierre del turno. Se comprobó que el primer ingreso aparece en la lista al verificar el segundo, que el duplicado conserva el conteo y que los diálogos centrados muestran el registro y resumen correspondientes. Referencias [Command Search Input](https://21st.dev/@pedro21062014/components/command-search-input) y [Streaming Data Rows](https://21st.dev/@rmahammad/components/streaming-data-rows) de 21st. Se parte de un turno abierto con datos de ejemplo. Punto de continuación: revisión del prototipo por el propietario.

2026-12-01 — Revisión de T-UX-12-I (E4) aprobada con «integralo al sistema» e integrada en el commit `6281ffa`. El rol Control de puerta usa los datos del turno, muestra el carné 2D antes de escanear y conserva los cinco ingresos confirmados durante la siguiente verificación. Ver todos, Por grado y el resumen del cierre se abren centrados. 7/7 pruebas HTTP de regresión, tipado del árbol actual y candidato aislado, y verificación independiente de fuente PASS. La evaluación visual sigue en la simulación integral. Punto de continuación: E5, revisión de Aula docente (ST-15). [Evidencia](evidencias/T-UX-12-I.md).

2026-12-01 — Ajuste de T-UX-12-I (E4), commit `3df1764`. Al confirmar un ingreso del rol Control de puerta, el mismo turno abierto retoma la cámara y el campo recibe foco sin F2. Regresión HTTP 7/7, tipado y revisión independiente de fuente PASS. La prueba con cámara física corresponde a la simulación integral. Continúa E5, Aula docente (ST-15). [Evidencia](evidencias/T-UX-12-I.md).

2026-12-01 — E5 Aula docente (ST-15) en revisión del propietario tras «haber diseña ael prototipo». En [Figma](https://www.figma.com/proto/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?page-id=272%3A122&node-id=274-124&starting-point-node-id=274%3A124) están conectados la apertura de sección, el registro manual o QR simulado y el cierre. Se verificaron los estados y el resumen con los nombres pendientes. [Revisión 03](../design/ST-15/revision-03.md).

2026-12-01 — E5 Aula docente (ST-15) aprobada con «entonces ya no, integra la pnatalla de que hiciste» e integrada en `5fbe525`. Asistencia en aula usa el padrón, el registro manual y QR, y el cierre versionado del servidor. Regresión HTTP de Aula 5/5, tipado del árbol actual y candidato aislado, y revisión independiente de fuente PASS tras corregir el primer registro manual. La validación visual y del lector físico sigue en la simulación integral. Punto de continuación E6, Portal familiar. [Evidencia](evidencias/T-UX-15-I.md).

2026-12-01 — E6 Portal familiar (ST-26), vista Hoy en `REVIEW` tras «adelante diseñalo». El diseño editable incluye dos estudiantes ficticios, registros separados, semana con feriados y calendario 2D. En Figma se comprobaron el cambio de estudiante y los cuatro diálogos centrados con desenfoque. Punto de continuación: aprobación de Hoy por el propietario. [Revisión 05](../design/ST-26/revision-05-hoy.md).

2026-12-01 — E6 Hoy del Portal familiar (ST-26) aprobada con «integralo» e integrada en React en `c1fb7ef`. Usa la asistencia y la semana del estudiante vinculado, ilustración de Figma, diálogos centrados y selección compartida con las otras vistas. Regresión ST-26 4/4, tipado y verificación independiente `PASS`. La comprobación visual queda para la simulación integral. Punto de continuación: revisión de las demás vistas de E6. [Evidencia](evidencias/T-UX-26-I.md).

2026-12-01 — E6 Calendario del Portal familiar (ST-26) en `REVIEW` en Figma. Incluye mes, días y feriados diferenciados, ficha de la fecha seleccionada y selector centrado con desenfoque. Se verificaron las variantes de noviembre, diciembre y dos estudiantes ficticios. Punto de continuación: revisión de Calendario por el propietario. [Revisión 06](../design/ST-26/revision-06-calendario.md).

2026-12-01 — E6 Calendario mantiene `REVIEW` con el ajuste solicitado. Agregada la figura 2D editable de una lupa sobre la hoja de asistencia debajo de la ficha del día. Ubicación verificada en las doce variantes del mismo prototipo. [Revisión 06](../design/ST-26/revision-06-calendario.md).

2026-12-01 — E6 Calendario en `REVIEW` con la ficha alineada al mes, la ilustración integrada en un pie fijo y la leyenda agrupada bajo la cuadrícula. Se comprobó la distribución en las doce variantes. [Revisión 06](../design/ST-26/revision-06-calendario.md).

2026-12-01 — E6 Calendario en `REVIEW` con una personita 2D en el selector de estudiante. Nombres, secciones y enlaces del selector verificados en las doce variantes. [Revisión 06](../design/ST-26/revision-06-calendario.md).

2026-12-01 — E6 Calendario aprobado con «integralo» e integrado en React en `d8de711`. Usa el mes y las fechas escolares, estados independientes, feriados, ficha y notas, además de la ilustración y la personita del selector. Pasaron las cuatro regresiones de ST-26, el tipado y la verificación independiente. La comprobación visual queda para la simulación integral. Punto de continuación E6, Historial y Mis datos. [Evidencia](evidencias/T-UX-26-I.md).

2026-12-01 — E6 Historial del Portal familiar en `REVIEW` en Figma. Resumen mensual con totales que resaltan fechas, calendario compacto, ficha centrada, selector de estudiante y carpeta 2D integrada. Verificación estructural con datos ficticios de noviembre y diciembre. Punto de continuación: revisión de Historial por el propietario. [Revisión 07](../design/ST-26/revision-07-historial.md).

2026-12-02 — E6 Historial mantiene `REVIEW` con acceso directo a los meses desde el nombre del mes y una ficha centrada para cada fecha. La ficha separa la hora de ingreso de Puerta y la del registro de Aula, con segundos cuando hay registro. Se verificaron diez meses de ejemplo para dos estudiantes. [Revisión 07](../design/ST-26/revision-07-historial.md).

2026-12-02 — E6 Historial aprobado con «integralo» e integrado en React en `60d80de`. Meses disponibles del estudiante, totales interactivos, ficha centrada con horas de ambos controles y carpeta 2D aprobada. Pasaron las cuatro regresiones de ST-26, el tipado y la verificación independiente. Comprobación visual en la simulación integral. Punto de continuación E6, Mis datos. [Evidencia](evidencias/T-UX-26-I.md).

2026-12-02 — E6 Mis datos del Portal familiar en `REVIEW` en Figma. Dos tarjetas con contacto propio e institucional, vínculos activos y acceso a Hoy, más la libreta de contactos 2D. Se verificaron ambos destinos de estudiante y el estado de ejemplo sin vínculos. Punto de continuación: revisión de Mis datos por el propietario. [Revisión 08](../design/ST-26/revision-08-mis-datos.md).

2026-12-02 — E6 Mis datos aprobada con «integralo» e integrada en React en `c6edf87`. Consulta el perfil de apoderado y sus vínculos vigentes, presenta las figuras aprobadas y abre Hoy con el estudiante seleccionado. Regresión ST-26 4/4, tipado y verificación independiente `PASS`. Las cuatro vistas del Portal familiar completan E6. Punto de continuación en la simulación visual integral con datos sintéticos. [Evidencia](evidencias/T-UX-26-I.md).

2026-12-02 — Demo de Puerta de la landing pública en `REVIEW` tras «diseñalo en figma». El prototipo muestra dos ingresos consecutivos en un celular realista con selector lateral y verificación previa. Punto de continuación en la aprobación de esta propuesta antes de integrar la sección y pasar a la simulación integral. [Prototipo y brief](../design/ST-00/landing-demo-puerta.md).

2026-12-02 — Demo de Puerta aprobada con «integralo al lading» e integrada en `d3d5152`. «Cómo funciona» presenta dos ingresos ficticios consecutivos, la reapertura del lector y los ingresos recientes en el mismo teléfono. Tipado, sintaxis, recursos locales y verificación independiente de fuente `PASS`. Punto de continuación en la simulación integral de los cuatro roles con datos ficticios. [Evidencia](evidencias/T-UX-00-I.md).

2026-12-02 — Propuesta de landing completa centrada en Puerta en `REVIEW`. La composición reúne carné 3D, demo de Puerta, seguimiento de Dirección con planilla 2D y la foto real del portón. Punto de continuación en la revisión y aprobación del propietario. [Diseño y brief](../design/ST-00/landing-enfoque-puerta.md).

2026-12-02 — Revisión del tramo inferior de la landing en `REVIEW` tras «adelante». La portada, la cinta y la demo toman las capturas del propietario como referencia. El prototipo comienza después del celular, con los dos turnos, grados desplegables y un cierre con el portón real y la figura 2D. Punto de continuación en la aprobación de esta revisión. [Prototipo y brief](../design/ST-00/landing-enfoque-puerta.md).

2026-12-02 — Revisión de la landing pública para toda la comunidad escolar en `REVIEW`. El bloque debajo de la demo abre en Familias y permite pasar a Portería y Dirección. Se verificaron las tres vistas, los seis cambios de vista y el enlace al detalle por turno. Punto de continuación en la aprobación visual del propietario. [Prototipo y brief](../design/ST-00/landing-enfoque-puerta.md).

2026-12-02 — Rediseño visual del bloque por rol en `REVIEW`. Se integró el selector subrayado a la cuadrícula durazno. Se revisaron en Figma los estados de la ficha y el reloj de Familias, el carné de Portería y la gráfica por turno de Dirección. Se comprobó el enlace de cada turno con su detalle por grado. Punto de continuación en la aprobación del nuevo prototipo. [Prototipo y brief](../design/ST-00/landing-enfoque-puerta.md).

2026-12-02 — Revisión final de la landing `DONE` en local tras «integralo asi nomas». Commit `7e1df2f` de T-UX-00-I. La página pública presenta el ingreso por rol, la entrada del colegio y el acceso institucional. La prueba de la ruta pública, el tipado y la verificación independiente de fuente y seguridad pasaron. Punto de continuación en la preparación para producción autorizada. [Evidencia](evidencias/T-UX-00-I.md).

2026-12-03 — Horario de Aula y modo solo Puerta `DONE` en la instalación local. T1 `63320fd` fija el corte por turno y conserva las marcas de listas sin cerrar. T2 `0861345` integra el interruptor en Horarios y calendario, retira Aula de la navegación y difiere la carga de sus pantallas. Migración 054 aplicada y ruta local operativa. Pasaron cuatro pruebas nuevas, 95 casos de regresión, tipado y verificación independiente. Punto de continuación en la simulación local de Dirección y Docente con los horarios que configure el propietario. [Evidencia de T1 y T2](../odd/tasks/aula-turnos-modo-puerta.md).

2026-12-03 — Corrección T2/S2 `DONE` en `0dec000` por la observación del propietario sobre el interruptor ausente en Monitor. Ajustes de Aula vuelve al Monitor con su confirmación centrada. Se conserva la entrada de ADMIN al apagar Aula, se detienen las consultas operativas y se permite reactivarla allí. Comprobación de tipos, revisión independiente y respuesta local HTTP 200 verificadas. Punto de continuación en la simulación funcional del propietario. [Evidencia T2](../odd/tasks/aula-turnos-modo-puerta.md).

2026-12-03 — Guardado de canales T2/S2 corregido en `473484b`. El error HTTP 503 provenía de reutilizar un parámetro SQL en columnas UUID y VARCHAR de auditoría. La consulta usa parámetros separados. Dos casos nuevos por el handler real y PostgreSQL reprodujeron el fallo y pasaron tras corregirlo; también pasaron una regresión HTTP existente y el tipado. Revisión independiente de código correcta. Su sonda SQL adicional quedó sin ejecución por timeout de conexión, con prueba SQL y funcional observada por el orquestador. Aplicación local operativa y clúster aislado cerrado al finalizar. [Evidencia T2](../odd/tasks/aula-turnos-modo-puerta.md).

2026-12-03 — T-UX-15-I, revisión 04 de Aula docente aprobada con «adelante» e integrada: grados desplegables, secciones compactas, horario y cantidades del servidor, cuaderno 2D y próxima apertura fuera de horario. Tipado y comprobación de diferencias PASS. Sin cambios a los registros, permisos o ventanas del servidor. Continúa la simulación del propietario en los pasos 5 y 6. [Evidencia](evidencias/T-UX-15-I.md).

2026-12-03 — T-UX-10-I corregido en 4519f12: Familias usa el padrón anual configurado en directorio, volantes, alta manual e importación; conserva las identidades y vínculos históricos. Se retiró el indicador de celulares de Fase 2. Cinco pruebas nuevas RED/GREEN y diez regresiones PASS, tipado/sintaxis PASS y verificación independiente S1/S2 PASS. Consulta real de lectura: 810 estudiantes, 40 secciones de 2027, sin alumnos históricos. Continúa la activación familiar del paso 5. [Evidencia](evidencias/T-UX-10-I.md).

2026-12-03 — T-UX-10-I, volantes familiares por lote, integrado en `98b4b5f`. Filtros, revisión de estudiantes, una página A4 por estudiante y recuperación del PDF original. Migración 055 aplicada en la instalación local. Pasaron 24 pruebas de Familias y la verificación independiente. Vista previa de 2027, Secundaria 5.º B con todos los estudiantes: 20 páginas. Continúa la emisión del primer lote en la simulación familiar. [Evidencia](evidencias/T-UX-10-I.md).

2026-12-03 — T-UX-10-I actualizado para alta exclusivamente con el volante familiar. Se retiraron las acciones de alta por Excel y manuales de Dirección. Se centraron los diálogos de Familias. Cuatro casos nuevos de rechazo HTTP y seis regresiones pasaron, junto con el tipado y la revisión de sintaxis. La prueba del propietario confirmó la vinculación de un apoderado de 5.º A. Continúa la simulación local de Puerta y Portal familiar. [Evidencia](evidencias/T-UX-10-I.md).

2026-12-03 — T-OPS-10, ensayo OCI. Querétaro verificada por API como región principal, oferta A1 y 200 GB gratuitos libres. Empaquetado ARM64 verificado y registrado en el commit local `7ce6b30` de `codex/despliegue-oci-staging`. Compose, tipado, prueba enfocada (10/10) y arranque de web/proceso de cierre pasaron. La etapa 3 espera autorización explícita para una red sin NAT Gateway tras el rechazo de la revisión automática; no se aprovisionaron recursos. [Plan](../docs/25_plan_despliegue_oci_staging.md) · [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-03 — T-OPS-10, etapa 3 verificada. Compartimento y red de ensayo en Querétaro, VMs APP y DB en `RUNNING`, 1 OCPU y 6 GB cada una, 150 GB de disco en total y cero NAT Gateway. DB queda privada con volumen de datos adjunto de 50 GB. Continúa la preparación de PostgreSQL y la restauración de la base sintética. [Plan](../docs/25_plan_despliegue_oci_staging.md) · [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, preparación local del despliegue. Imagen ARM64 exportada y respaldo local de 810 estudiantes sintéticos con 189 días lectivos generado. Faltan 11 días para el escenario de capacidad y la prueba de restauración. La instalación en Oracle espera acceso de administración por un canal privado autorizado. SSH a APP expiró antes de autenticar con origen variable y la regla existente sigue restringida. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, aplicación y proceso de cierre operativos en OCI. PostgreSQL 18.7 privado con TLS, respaldo sintético restaurado y 810 estudiantes verificados. `/workspace` respondió HTTP 200 internamente. Se revocó la regla de SSH temporal y se retiraron las copias temporales de credenciales. Pendientes el acceso HTTPS público, los 11 días restantes del escenario de carga, respaldos del entorno y CD. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, publicado el HTTPS temporal mediante Cloudflare Quick Tunnel. Comprobación externa con HTTP 200 en la web y 401 en el padrón sin sesión. El servicio de cierre sigue activo y el puerto web permanece en la interfaz local de APP. Pendientes la prueba de QR desde un teléfono, el dominio fijo, la caché configurable, carga, respaldo y CD. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, respaldo diario en preparación. Identidad de recuperación verificada en el equipo y paquete sin claves privadas en Cloud Shell. La conexión privada se estableció, con SSH a APP aún filtrado. Pendientes la regla temporal de acceso, la primera copia, el temporizador y la restauración. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, respaldo diario de Oracle activo a las 02:00 de Perú. La primera copia cifrada se descargó, descifró y restauró en un PostgreSQL 18 temporal y aislado. Se verificaron 810 estudiantes sintéticos, 144 872 ingresos de Puerta y 142 681 resultados de Aula. La regla SSH temporal se retiró. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, CD activo en Oracle. GitHub Actions publicó la imagen privada de `65e0b6b` al pasar el CI. La web y el proceso de cierre de Puerta arrancaron con ese digest. HTTPS público respondió 200. El temporizador completó su revisión automática y quedó programado cada cinco minutos. Se retiraron el acceso SSH temporal y el material transitorio de Cloud Shell. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-04 — T-OPS-10, dirección fija del piloto publicada en https://asistencia.menteclara.world/login mediante Cloudflare Tunnel gestionado. El acceso por HTTPS devolvió 200 y la API de Puerta sin sesión devolvió 401 sin cachearse. El proceso de despliegue conserva los servicios en la VM APP y se retiró el SSH temporal. [Bitácora](../odd/tasks/operacion-seguridad-v3.md).

2026-12-05 — T-OPS-10, dirección oficial del piloto actualizada a https://controldeasistenciampb.art/login en la VM APP de Oracle. Se reutilizó el túnel de Cloudflare existente. Tras recrear el contenedor web, HTTPS devolvió 200, el formulario vacío pasó de 403 a 422 y la API de Puerta sin sesión devolvió 401 con `private, no-store`. La prueba de inicio de sesión con una cuenta quedó pendiente. Se verificó el retiro de la regla SSH temporal y de los archivos de transferencia en Cloud Shell.

2026-12-05 — T-OPS-10, caché CDN activa en Cloudflare Free para consultas GET y HEAD a `/_next/static/*` de `controldeasistenciampb.art`. La regla `asistenciaqr_versioned_static` respeta `Cache-Control` del origen y omite la caché de borde si falta ese encabezado. Se verificó `HIT` para CSS y JavaScript versionados. `/login` devolvió 200 y `/api/v1/gate/context` sin sesión devolvió 401, ambos con `private, no-store` y `DYNAMIC`. No se usó Cache Reserve.

2026-12-05 — T-OPS-10, ensayo local del pico de inicio de sesión con PostgreSQL 18 aislado, 55 migraciones y 411 cuentas sintéticas. Se ejercitaron los manejadores reales de `POST /api/v1/auth/login` y `GET /api/v1/me` mediante un adaptador HTTP local. Con 10 y 100 llegadas en 10 segundos se verificaron 10/10 y 100/100 sesiones, con p95 de recorrido de 1,31 s y 1,17 s. Con 300 llegadas en 10 segundos se verificaron 103/300 sesiones y en la repetición de diagnóstico 211/300. Esta última registró 68 respuestas 503 en login, 21 en `/me`, hasta 270 esperas por conexiones y p95 de recorrido de 23,21 s entre las sesiones exitosas. Ambos clústeres temporales se detuvieron. Pendiente diagnosticar autenticación y repetir en un entorno OCI autorizado antes de estimar la capacidad pública.

2026-12-05 — T-OPS-10, ensayo de inicio de sesión contra el piloto de OCI por el dominio público de Cloudflare. En ventanas de 10 s se verificaron 10/10, 100/100 y 300/300 sesiones mediante `POST /api/v1/auth/login` seguido de `GET /api/v1/me`. Los p95 del recorrido fueron 0,790 s, 0,797 s y 8,916 s. El pico de 300 completó todas las sesiones sin errores, pero incumplió el umbral preliminar de 2 s. `/login` respondió 200 después de la carga. El primer borrado de datos temporales excedió el tiempo de espera de PostgreSQL. Se revocaron y eliminaron las 411 cuentas sintéticas en lotes y se verificó que no quedaron el colegio de ensayo, la regla SSH ni los archivos temporales de Oracle. Cloud Shell volvió a la red original. Pendientes el perfil del cuello de botella, el ensayo mixto con Puerta y Aula y la medición de MFA.

2026-12-06 — T-OPS-10, repetición pública del ensayo de capacidad de inicio de sesión contra `https://controldeasistenciampb.art` desde Cloud Shell público de OCI. Las etapas de 10 y 100 verificaron 10/10 y 100/100 sesiones sin errores, con p95 de recorrido de 0,719 s y 0,390 s; la etapa de 300 verificó 300/300 sin errores, pero alcanzó p95 de login de 7,375 s y p95 de recorrido de 9,312 s, por encima del objetivo preliminar de 2 s. Se eliminaron 411 roles, 411 cuentas y el colegio sintético; se retiraron la llave, los archivos temporales y las dos reglas NSG de SSH de la prueba, conservando solo la regla preexistente `38.34.191.233/32`. La conexión temporal de consola de instancia quedó en estado `DELETED` y Cloud Shell se cerró. Pendiente perfilar el cuello de botella antes de optimizar la ruta de autenticación.

2026-12-05 — T-OPS-10, correo de invitaciones al personal preparado. Brevo Free confirmó la autenticación de `controldeasistenciampb.art` y la verificación de su remitente tras publicar cuatro registros aditivos en Cloudflare. En local se corrigió el origen público del enlace y se probó su entrega por SMTP en una red local, con PostgreSQL aislado y cuentas sintéticas. Continuación: verificación telefónica de Brevo, conexión SMTP en OCI y ensayo de recepción real tras publicar por CI/CD. [Bitácora](../odd/tasks/staff-invitation-email.md).

2026-12-07 — Demo Cloudflare, tarea 9: tres fichas sintéticas antiguas y sus archivos exclusivos eliminados de Neon/R2. Cambio general del borrado anual preparado localmente y sin publicar; migración 059 no aplicada a Neon. Revisión independiente y pruebas enfocadas superadas. Pendiente aprobación explícita del diseño en `public/design/roster-cleanup-preview.html`; luego integrar el diálogo, revisar la migración, desplegar solamente la copia de demo y verificar el resultado. Bitácora: `odd/tasks/cloudflare-demo.md`.

Cloudflare demo bulk photo import: parser f6649e0 and backend 1008b7b implemented locally with focused backend/PostgreSQL checks, typecheck and Worker build. Figma revision 501:132 ready for owner review; visual integration, migration 060 and deployment remain pending.

2026-12-08 — Demo Cloudflare, tarea 10.4: pantalla de importación masiva integrada y aprobada para push; ZIP, revisión, confirmación, progreso y reintento conectados al backend. Migración 060 aplicada y checksum confirmado en Neon de demo. Typecheck, 9 pruebas enfocadas de backend, build de Worker y revisión independiente PASS; corregida recuperación de estado tras confirmación/reintento. Sin pruebas frontend, navegador ni comprobación de despliegue. Evidencia: odd/tasks/cloudflare-demo.md.

Delivery: tarea 10.4 DONE, commit 565f99f pushed to demo/feature/cloudflare-demo. Deployment status not checked by explicit owner instruction. Pending acceptance: synthetic photo upload in deployed app and deferred Telegram test.
