# Registro de decisiones y configuración real

DEC confirmadas: docs/01. DT: docs/adr. DP: docs/20. No convertir los siguientes campos en datos reales por rellenarlos con ejemplos.

**DEC-16 · 2026-11-05:** el propietario indica que todos deben registrar asistencia y que no existen exenciones individuales; acepta determinar la falta de ingreso al cierre de puerta, con puerta y aula independientes. La adaptación del código y contratos y el tratamiento de datos históricos quedan pendientes. Véase [ADR-14](../docs/adr/ADR-14.md).

**DEC-17 · 2026-11-05:** una sola lista de aula por sección y día; el administrador no configura horas de aula para pasar lista. La adaptación del sistema y la pantalla está pendiente. Véase [ADR-15](../docs/adr/ADR-15.md).

**DEC-18 · 2026-11-05:** al cerrar la lista de aula, quien no tenga registro debe quedar como «No registrado», sin contar como falta. El código actual todavía lo convierte en ausencia; faltan adaptar el sistema, los contratos y los reportes, y definir el tratamiento de datos históricos. La decisión no modifica puerta ni resuelve la puntualidad de aula. Véase [ADR-15](../docs/adr/ADR-15.md).

**DEC-19 · 2026-11-23:** el propietario indicó que el sistema de asistencia es independiente de la matrícula del colegio y que traslados y retiros se quitan del flujo. La solución usa un padrón importado y entiende «se elimina del sistema» como desactivación local con historial y auditoría. Véase [ADR-16](../docs/adr/ADR-16.md).

**DEC-20 · 2026-11-24:** el propietario aprobó consolidar las 23 superficies pendientes en 6 pantallas operativas reales (`ST-12` Puerta unificada, `ST-15` Aula unificada, `ST-08` Personal y asignaciones, `ST-10` Apoderados y vínculos, `ST-23` Supervisión y reportes, `ST-26` Portal familiar unificado), permitir activar/desactivar independientemente Puerta o Aula a nivel colegio, descartar `ST-20`, `ST-22` y `ST-30..34`, y eliminar definitivamente `prompts/` y `design/ST-04/figma-preview/`. Véase [ADR-17](../docs/adr/ADR-17.md).

**DEC-21 · 2026-11-24:** el propietario confirmó para **Asistencia en aula (`ST-15`)** la pizarra gradual de secciones (disponibles arriba; en curso/cerradas abajo en gris bloqueadas con nombre del responsable, sin desaparecer), límite estricto de **1 lista abierta a la vez por docente** (al iniciar desaparece el selector de otras aulas), candado de confirmación previo a iniciar, botón **Cancelar apertura / Liberar sección** para el docente mientras tenga 0 registros confirmados, y **separación completa de pantallas por rol**: menú y flujo enfocado para **Docente** frente a un **Monitor en Tiempo Real de Aulas** para **Administrador** (inspección en vivo, destrabe/toma de control, apertura de emergencia y reapertura auditada). Véase [ADR-18](../docs/adr/ADR-18.md).

**DEC-22 · 2026-11-25:** el propietario decidió simplificar la gestión de personal eliminando definitivamente «Tutor de sección», «Primer registrador», «Suplencias» (`ST-09`) y la asignación manual de «ámbitos/grants» con fechas. El personal del colegio usa únicamente los 3 roles **`ADMIN`**, **`TEACHER`** y **`CONTROL_STAFF`** (con alta manual por invitación de 72 h en `ST-08`), mientras que supervisión, justificaciones y exportación Excel/PDF quedan centralizados en `ADMIN`. Tanto en frontend como en backend (`T-UX-08-I`), tener el rol **`CONTROL_STAFF`** o **`TEACHER`** activo autoriza y carga automáticamente la jornada de hoy lista para iniciar, conservando bloqueo inmediato al suspender cuenta o retirar el rol. Véase [ADR-19](../docs/adr/ADR-19.md).

**DEC-23 · 2026-11-25:** el propietario aprobó para **`ST-10` (Apoderados y vínculos)** el **modelo híbrido** dentro de `Estudiantes` (4.ª pestaña): (a) **Volantes / Códigos QR familiares por sección en lote (PDF)** de un solo uso para que los propios padres se registren y vinculen en su celular sin digitación manual de 800 invitaciones; (b) **Importación masiva por Excel/CSV** con vista previa y agrupación automática de hermanos cuando el colegio entregue padrón de padres; y (c) alta/edición/revocación puntual auditada, guardando celular `+51` y contacto principal. Asimismo, confirmó que el **Portal Familiar (`ST-26`)** será **100 % solo lectura al detalle de sus hijos** (sin envío de justificaciones por el padre), y fijó el orden de **Fase 2 (notificaciones en tiempo real a costo \$0)**: **1.° Bot oficial de Telegram**, **2.° PWA / App móvil instalable con Web Push (si hay tiempo)** y **WhatsApp oficial** únicamente en el futuro si el colegio asume su costo. Véase [ADR-20](../docs/adr/ADR-20.md).

| Campo | Estado |
|---|---|
| Nombre y logo del colegio | PENDIENTE |
| Horas de puerta de primaria/mañana | PENDIENTE |
| Horas de puerta de secundaria/tarde | PENDIENTE |
| Horas para pasar lista en aula | No las configura el administrador (DEC-17); adaptación pendiente |
| Puntualidad de aula | El propietario confirmó que no existe tardanza en aula; adaptación técnica pendiente |
| Catálogo de secciones, salones y responsables | PENDIENTE |
| Padrón/fotos/vínculos verificados | Pendiente. Para diseñar la compatibilidad del importador, confirmar encabezados, código y distribución de archivos del padrón. |
| Datos de responsable institucional y soporte | PENDIENTE |
| Conservación/fundamento/aviso/proveedores | PENDIENTE |
| Hosting y plan autorizado | PENDIENTE |
| Identidad/SMTP de acceso | PENDIENTE |
| Backup independiente y política RPO/RTO | PENDIENTE de configuración/aceptación |
| Piloto y acta de entrega | NO REALIZADOS |
| Canales de asistencia fase2 | FUERA DE FASE 1 |

## Plantilla de resolución

ID DP/ADR; decisión concreta; evidencia de quién la adoptó; fecha; alcance; documentos/tareas/pruebas afectados; responsable de implementación. Sin valores de secretos: registrar ubicación en gestor y nombres de variables únicamente.
