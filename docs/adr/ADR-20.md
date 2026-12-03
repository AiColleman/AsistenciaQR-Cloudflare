# ADR-20 — Vinculación híbrida de apoderados (Volantes QR por salón + Excel), Portal Familiar 100 % lectura y hoja de ruta Fase 2 (`DEC-23`)

**Estado:** DEC-23 confirmada por el propietario el 2026-11-25 («me gusta el hibrido», «recuerda que los padres deben solo observar a detalle de susu hijos», «primero seria telegram, y como segunda opcion seria app movil», «SI HAY TIEMPO CREAMOS LA APP, AHORA IMPLEMENTA LA PANTALLA, GUSRADA ESTAS DECIONES EN ENGRAM»).

## Contexto

En una institución de ~800 estudiantes (~600–800 familias), emitir invitaciones manuales una por una desde Administración es inviable operativamente, y al mismo tiempo no existe certeza previa de si el Excel entregado por cada colegio incluirá datos completos y actualizados de los apoderados. Además, en Fase 2 se requerirán notificaciones de ingreso en tiempo real sin asumir costos variables mensuales de WhatsApp Business API mientras la institución no decida contratarlos.

## Decisión (`DEC-23`)

1. **Modelo híbrido en `ST-10` (Apoderados y vínculos, 4.ª pestaña dentro de `Estudiantes`):**
   - **Vía A — Volantes QR familiares por lote o estudiante:**
     - Administración filtra el padrón del año lectivo vigente por nivel, grado, sección y estado de activación. Revisa los nombres y el número de hojas antes de emitir un PDF con una página A4 por estudiante. Cada página incluye los datos del estudiante, el QR familiar, el código manual, instrucciones y vencimiento.
     - El PDF cifrado se guarda con la emisión de los códigos. Administración con segundo factor puede volver a descargar el original mientras el lote esté vigente en el año actual. Reemitir un volante reemplaza el código anterior pendiente.
     - El apoderado escanea el QR en su celular (en `/access?flow=family`), registra sus nombres, parentesco, celular (`+51 9...`), correo y contraseña propia, quedando creado y vinculado automáticamente a su hijo (y pudiendo vincular hermanos adicionales con sus respectivos códigos sin duplicar su cuenta).
   - **Vía B — Importación masiva por Excel/CSV con vista previa (`GUARDIANS`):**
     - Si el colegio dispone de padrón con apoderados, el Administrador sube el archivo CSV/XLSX, mapea columnas contra el estudiante del padrón (por código o documento del estudiante, **nunca adivinando por apellido**), revisa en vista previa la agrupación automática de hermanos (mismo DNI/celular/correo del apoderado) y confirma en bloque los vínculos, celulares y correos.
     - Si luego se entregan volantes QR a familias ya precargadas por Excel, la activación enlaza la cuenta al registro de apoderado existente sin duplicarlo.
   - **Vía C — Gestión y revocación puntual:**
     - Registro manual rápido para altas aisladas a mitad de año, edición de teléfono/correo/contacto principal y **revocación inmediata auditada** de cualquier vínculo o código pendiente.

2. **Portal Familiar (`ST-26`, Pantalla 6 de 6 `DEC-20`) 100 % de solo lectura al detalle:**
   - Los apoderados únicamente observan al detalle la información de sus hijos con vínculo activo (selector de hermanos, estado de **Hoy** con Puerta y Aula separados, calendario mensual e historial diario con horas exactas).
   - Se retira del alcance del portal familiar el envío de solicitudes/justificaciones o edición de asistencia por parte del apoderado; toda justificación o corrección se gestiona institucionalmente por Administración (`ADMIN`).

3. **Hoja de ruta acordada para Notificaciones en Tiempo Real (Fase 2, costo variable \$0):**
   - **Prioridad 1 en Fase 2:** **Bot oficial de Telegram** (costo \$0 por mensaje, vinculación en 1 clic desde el portal familiar).
   - **Prioridad 2 en Fase 2 (si hay tiempo disponible):** **PWA / App móvil instalable con Web Push estándar (VAPID)** reutilizando el Portal Familiar web sin construir desde cero ni incurrir en costos de tiendas.
   - **Futuro opcional (asumido por el colegio):** **WhatsApp Business API oficial**, dejando desde Fase 1 en `ST-10` el celular normalizado (`+51`) y el indicador de contacto principal listos en base de datos.
