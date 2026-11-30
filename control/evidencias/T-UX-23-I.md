# T-UX-23-I · Supervisión y reportes

**Estado** · DONE · **Diseño aprobado** · `35aaf7d` · **Integración** · `38d769a`

El propietario aprobó la revisión 02 para integración el 2026-11-25 con «mas adelante lo mejoramos , implementalo o integralo». [Diseño](../../design/ST-23/revision-02.md)

## Entrega

- Administración accede desde **Asistencia → Supervisión y reportes**. La fecha y el nivel determinan las secciones, y el turno proviene de la estructura del colegio.
- Puerta consulta padrón, ingresos confirmados, pendientes, últimas llegadas e incidencias. Actualiza la jornada de hoy cada 15 segundos mientras se consulta el tablero y el turno admite registros. La consulta conserva el estado de revisión y usa una instantánea de lectura.
- Aula muestra estados separados, detalle de sesión, sesiones abiertas de fechas anteriores y solicitudes. La decisión confirma la versión revisada y el motivo en la misma transacción que su registro idempotente.
- CSV y PDF se restringen al nivel, sección, rango y control solicitados. La descarga se revalida para la cuenta titular con rol y MFA vigentes.

[Abrir Supervisión y reportes en la aplicación local](http://127.0.0.1:3000/workspace?tab=supervision).

## Comprobaciones

- `node node_modules/vitest/vitest.mjs run --no-file-parallelism tests/unit/supervision-http.test.ts` · 7/7, incluidas validación de entrada, decisiones, descargas privadas y columnas por control.
- `tests/integration/supervision-dashboard-st23.test.ts` · 2/2 en PostgreSQL local. Confirma padrón e ingreso real, sección por nivel, pendientes de calidad desconocida y reporte Puerta con Aula desactivada. El segundo caso comprueba la sesión y el resultado de una solicitud sin sesión explícita y el reemplazo dentro del padrón. El ensayo inicial se trasladó a un colegio sintético aislado tras detectar una restricción de clave foránea en los datos de prueba antiguos.
- `tests/integration/report-rep-03.test.ts` · 11/11 y `tests/integration/report-rep-04.test.ts` · 9/9 en PostgreSQL local. Regresiones de archivos y autorización.
- `npm run typecheck` · PASS. Sintaxis de `supervision.js` y `workspace.js`, y escaneo Impeccable de los archivos propios de ST-23 · PASS.
- **Verificación independiente `verify` · PASS.** La primera revisión detectó una sustitución sin identidad en la comparación y solicitudes sin sesión explícita que mostraban un estado incorrecto. Se corrigieron juntas. La verificación acotada confirmó la sesión determinista y la comparación de ambos estudiantes.
- Aplicación local `127.0.0.1:3000` · HTTP 200 para el espacio de Supervisión y reportes y su JavaScript. La consulta de datos sin sesión devolvió HTTP 401.
- La revisión visual integral está reservada para la simulación de Fase 1 acordada.

## Límites conocidos

- Los reportes históricos de Aula utilizan las matrículas activas del generador anterior. Las transferencias históricas pueden quedar fuera de ese reporte.
- Las solicitudes muestran si hay un respaldo registrado. Abrir un respaldo requiere un servicio de almacenamiento y lectura privada de evidencias.

`Risk: items 1, 2, 4` · archivos privados persistidos, autorización ADMIN y MFA, idempotencia y concurrencia de decisiones.

Próximo ID elegible · `T-UX-26-D`, Portal familiar.

## Revisión Figma de Reportes · 2026-11-30

El propietario aprobó integrar Puerta y Aula en [Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM?node-id=131-1608) y dejó el nuevo PDF para después. En `/workspace → Reportes` se consultan días lectivos agrupados por semana, períodos mensuales y anuales, turnos y secciones. Puerta muestra los tres listados nominales y la hora de ingreso disponible. Aula muestra la hora registrada y distingue entre lista cerrada, sin cerrar y no tomada. Se conservan el exportador por nivel/sección y el acceso a la revisión de solicitudes.

- `npm run typecheck` · PASS en la revisión final. Sintaxis del puente JavaScript · PASS.
- `tests/unit/supervision-http.test.ts` · 15/15, incluida la regresión nueva de acceso, control habilitado, fechas y caché privada. La prueba nueva observó RED antes de implementar la ruta.
- `tests/integration/supervision-dashboard-st23.test.ts` · 4/4 en PostgreSQL local con colegio sintético. Se amplió la prueba de Puerta y se añadió la prueba de Aula. El entorno restringido bloqueó el intento inicial de conexión local. Se reejecutó únicamente el caso de Aula (1/1) tras verificar el nivel usado por el exportador existente.
- Verificación independiente de seguridad · PASS, incluida la revisión acotada del puente de exportación. Alcance ADMIN/MFA por colegio y control, joins por colegio, listados nominales por sección y transacción de solo lectura.
- La inspección visual queda en la simulación integral acordada. El nuevo flujo PDF queda pendiente.

`Risk: item 2` · lecturas nominales de asistencia autorizadas por colegio.

## Ventana Exportar · 2026-11-30

El propietario autorizó integrar el [prototipo de Exportar](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM?node-id=163-1608). La ventana nativa de Reportes ofrece Todo el colegio, Turno, Sección y Estudiante, conserva Puerta o Aula y precarga la jornada consultada. Permite ajustar el período y muestra un resumen del alcance real antes de descargar.

- PDF usa el exportador institucional. Excel genera un libro `.xlsx` con `Resumen`, `Detalle` y, en Aula cuando corresponde, `Listas no tomadas`. La confirmación aparece tras recibir un archivo del formato seleccionado.
- La generación conserva la clave idempotente al reintentar y la descarga revalida colegio y actor. La vista previa comparte la consulta del exportador mediante una transacción de solo lectura.
- `052_report_xlsx_format` aplicada en PostgreSQL local. La comprobación enfocada cubrió la persistencia, lectura y estructura OOXML del Excel y el PDF de un alcance histórico de Aula.
- `typecheck` y 21 casos enfocados de HTTP y PostgreSQL · PASS. Se observó RED para los cuatro alcances XLSX y el endpoint de vista previa antes de implementar. Quedaron fuera tres casos de integración de otros flujos de ST-23.
- Verificación independiente de seguridad · PASS. La revisión visual de la integración queda dentro de la simulación acordada.

`Risk: items 1, 2, 3` · formato persistido, autorización sobre datos nominales y contratos de exportación.
