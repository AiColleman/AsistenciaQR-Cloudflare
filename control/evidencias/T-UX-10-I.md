# Evidencia — T-UX-10-I · Apoderados y vínculos

**Estado:** `DONE`. La revisión 01 fue aprobada en `0080c53`. El propietario autorizó primero el frontend de la revisión 02 («pimero haz el frontend») y luego el cierre de la integración («pero termina todo de `T-UX-10-I`»).

**Commit de integración:** `58743e4`.

## Resultado de la integración

- **Pantalla 4 de 6 de Fase 1.** `/workspace → Estudiantes → Apoderados y vínculos` integra el directorio, el alta puntual, la emisión de PDF y el canje público limitado al estudiante del volante. [Contrato HTTP](../../contracts/01_catalogo_api.md#frontera-http-st-10).
- **Contacto verificado.** El editor actualiza celular y correo de contacto con confirmación institucional auditada. El contacto principal se elige por vínculo vigente y estudiante. Se comprueban las versiones del apoderado y del vínculo.
- **QR pendiente.** La revocación identifica el volante exacto, registra motivo y responsable y retira su capacidad de activación. Las operaciones de emisión, revocación y canje usan el mismo orden de bloqueo.
- **Excel y CSV.** El archivo se inspecciona para ofrecer encabezados reales. La confirmación exige una vista previa firmada para el mismo administrador, colegio, archivo y asignación. Incluye las versiones de fichas y vínculos afectados. Si cambian, el servidor rechaza la confirmación y pide una vista previa nueva.
- Cada escritura administrativa revalida la sesión, MFA y permisos dentro de la transacción, también al recuperar una respuesta por idempotencia. La auditoría y el resultado confirmado se guardan con el cambio de negocio.

## Correcciones verificadas

- Emisión y canje de códigos QR usan el mismo orden de bloqueo. El PDF se genera antes de confirmar la transacción. Un reintento recupera el resultado registrado por su clave. Si la respuesta ya no contiene el PDF, la interfaz informa la situación y permite una nueva emisión deliberada.
- Las mutaciones de ST-10, su auditoría y el resultado de idempotencia se confirman juntos. Un fallo revierte las tres partes. Dos solicitudes concurrentes con la misma clave recuperan el mismo resultado.
- La vista previa y la confirmación usan los mismos grupos por DNI, celular o correo. Las coincidencias ambiguas se rechazan. La importación admite celulares con prefijo `+51` y registra los IDs y versiones de los apoderados y vínculos afectados.

## Evidencia anterior del mismo candidato

- `npm run typecheck` — PASS.
- `vitest run --no-file-parallelism tests/unit/family-http.test.ts` — 4/4 casos PASS tras el ajuste de tipos y nuevamente tras el cambio transaccional.
- `vitest run --no-file-parallelism tests/integration/family-st10-dec23.test.ts` en PostgreSQL local con datos sintéticos — 7/7 casos PASS en la última reejecución. Dos casos nuevos cubren el prefijo `+51` y la agrupación con auditoría por vínculo. El tercero comprueba rollback y reintento concurrente. La primera ejecución quedó bloqueada por el acceso del sandbox a PostgreSQL. Con acceso local, se reprodujeron el rechazo del prefijo y el caso de agrupación, cuya fixture requería corregir un código de estudiante. Una ejecución intermedia dio 6/6 PASS.
- Verificación independiente `verify` — evaluación inicial FAIL. Revisión acotada posterior PASS para los seis hallazgos de ejecución corregidos.
- [Revisión 02](../../design/ST-10/revision-02.md) — HTTP 200 en localhost. Comprobación de entrega del HTML, sin pruebas de frontend ni inspección visual automatizada.

## Tramo de frontend

- Dentro de la pestaña existente, el editor de contacto abre desde la ficha del apoderado o desde un vínculo. Muestra el celular y correo registrados. El contacto principal se elige por estudiante.
- El botón para revocar un código se muestra en la ficha del estudiante cuando el directorio informa un volante pendiente. El diálogo identifica al estudiante y muestra la pista enmascarada del código.
- El diálogo de importación muestra el panel para asignar columnas después de elegir un archivo. La importación por encabezados reconocidos conserva su flujo de vista previa y confirmación. Cambiar de archivo o reabrir el diálogo descarta la vista previa anterior.
- En el tramo inicial los controles esperaban sus operaciones de backend. El cierre los conecta, muestra errores reales y confirma el resultado tras la respuesta del servidor.
- `node --check public/workspace/families.js`, comprobación de espacios del cambio y revisión estática independiente `verify` — PASS para este tramo. El detector de diseño señaló sombras en estilos existentes del workspace, fuera de estos controles.

## Verificación del cierre

- **Pruebas nuevas:** cinco casos distintos. Tres de integración en PostgreSQL local cubren contacto verificado, revocación de un código puntual y asignación con vista previa vinculada. Dos casos HTTP cubren permisos, repetición por idempotencia y el token de vista previa.
- **Regresiones:** 25 casos distintos. Los módulos enfocados terminaron con `family-st10-dec23` 10/10 PASS, `family-http` 6/6 PASS, `family-fam-02` 8/8 PASS y `access-http` 6/6 PASS.
- **Reejecución por corrección:** `family-st10-dec23` y `family-http` volvieron a pasar tras añadir versiones a la vista previa y revalidación a todas las escrituras. Las pruebas de esas dos reglas observaron RED antes de corregirlas. Las regresiones no afectadas conservaron su evidencia anterior.
- **Tipos y sintaxis:** `npm run typecheck` y `node --check` de `families.js`, `workspace.js` y `access.js` PASS.
- **Verificación independiente:** evaluación final y recheck acotado mediante `verify`. S1 y S2 PASS. S3 PASS por lectura estructural. La verificación visual integral de Fase 1 sigue reservada para la simulación conjunta acordada. No se ejecutaron pruebas de frontend ni suite global.

**Siguiente tarea elegible:** `T-UX-23-D`, Supervisión y reportes.

Risk: items 1, 2, 3, 4 y 6 (migración 051, activación pública y autorización por colegio, lector compartido de planillas, concurrencia e idempotencia y cobertura estática del frontend).
