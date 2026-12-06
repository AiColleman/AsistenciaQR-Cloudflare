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

## Corrección del padrón familiar anual · 2026-12-03

- Solicitud: «aca se esta mexxclando padrin anterior con lo del 2027 deben ser independientes, que es eso de 36 celulares istos? eliminalo».
- Se corrigió la consulta institucional que priorizaba el año pero recuperaba también estudiantes históricos. Directorio, volantes, vinculación manual e importación ahora comparten la matrícula del año configurado y su fecha efectiva; el año vigente tiene prioridad sobre uno futuro. Estudiantes, secciones, vínculos y apoderados devueltos corresponden al mismo padrón. Sin año configurado se devuelve un directorio vacío. Se conservaron las identidades y relaciones familiares almacenadas.
- Se eliminó «Celulares listos Fase 2» y las alusiones a avisos futuros en esta pantalla. Se conservan teléfonos y contacto principal. La cabecera identifica el año del padrón.
- Pruebas nuevas: cinco casos observaron RED antes de la corrección. El módulo enfocado `family-st10-dec23.test.ts` pasó 15/15 (5 nuevos y 10 regresiones) en PostgreSQL aislado 55439. Reejecución: un caso volvió a pasar después de explicitar el valor predeterminado tipado de la ficha sintética. `npm.cmd run typecheck`, `node --check public/workspace/families.js` y comprobación de diferencias PASS.
- Verificación independiente `odd-verify`: S1/S2 PASS, sin bloqueos. Sonda adicional en copia TEMP: colegio sin año devuelve cero estudiantes/secciones/apoderados/vínculos; volantes y alta manual rechazados sin mutaciones, identidad del estudiante conservada. Comparación con baseline confirma el fallo original. La sonda se reejecutó una vez por el orquestador como comprobación de la evidencia. Sin pruebas de frontend, navegador ni suite global.
- Comprobación de lectura en la base de la simulación: Año 2027, 810 estudiantes, 40 secciones, cero códigos del padrón histórico y cero vínculos actuales. Ninguna modificación de datos de la simulación. Clúster de pruebas cerrado al finalizar.
- `Risk: items 2, 3` por alcance de datos familiares y selección compartida en el onboarding, mitigado por las pruebas y verificación independiente. Revisión nativa desactivada por preferencia global.

## Volantes familiares por lote · 2026-12-03

- El propietario aprobó «implementalo de los padres adelante r». En **Apoderados y vínculos → Volantes QR por lote**, Dirección revisa el padrón del año lectivo configurado por nivel, grado, sección y activación antes de emitir. La vista incluye nombres, códigos, secciones, páginas y códigos pendientes que se reemplazarán. El servidor contrasta la revisión antes de escribir.
- Una hoja A4 por estudiante con nombre completo, sección, año, QR de activación, código manual, instrucciones y vencimiento. **Lotes de volantes** permite recuperar el PDF original durante su vigencia. La migración 055 guarda el PDF cifrado junto con los códigos y la auditoría. Las descargas requieren acceso de Administración con MFA y el ámbito del colegio y su año vigente. Las claves de idempotencia guardan metadatos, no el PDF.
- Tres casos seleccionados reprodujeron RED. `family-st10-dec23.test.ts` y `family-http.test.ts` pasaron 24/24 en PostgreSQL aislado. Se reejecutaron los dos casos afectados por el ajuste de PDF y ambos pasaron. Tipado, sintaxis JavaScript y comprobación de diferencias aprobados. PDF sintético de prueba con 810 páginas y 1,55 MB. Verificación de geometría y texto en dos páginas con Poppler y PDFPlumber.
- Verificación independiente S1–S3 aprobada. La sonda y su repetición por el orquestador comprobaron el descifrado del original, rechazo del contenido trasladado a otro lote, caducidad exacta y ausencia de cambios a los códigos. Se cerró la base de pruebas. Sin navegador ni pruebas de frontend.
- Migración 055 aplicada en la instancia local. `/workspace`, sus seis recursos y `families.js` respondieron HTTP 200. La consulta de prueba del año 2027 devolvió 810 estudiantes, 40 secciones y 20 páginas para Secundaria 5.º B con todos los estudiantes. Se usó la vista previa, que no emite códigos.
- `Risk: items 1, 2, 4` por el almacenamiento cifrado y el acceso a los volantes, y por la emisión transaccional. Revisión nativa desactivada por preferencia global.

## Verificación del cierre

- **Pruebas nuevas:** cinco casos distintos. Tres de integración en PostgreSQL local cubren contacto verificado, revocación de un código puntual y asignación con vista previa vinculada. Dos casos HTTP cubren permisos, repetición por idempotencia y el token de vista previa.
- **Regresiones:** 25 casos distintos. Los módulos enfocados terminaron con `family-st10-dec23` 10/10 PASS, `family-http` 6/6 PASS, `family-fam-02` 8/8 PASS y `access-http` 6/6 PASS.
- **Reejecución por corrección:** `family-st10-dec23` y `family-http` volvieron a pasar tras añadir versiones a la vista previa y revalidación a todas las escrituras. Las pruebas de esas dos reglas observaron RED antes de corregirlas. Las regresiones no afectadas conservaron su evidencia anterior.
- **Tipos y sintaxis:** `npm run typecheck` y `node --check` de `families.js`, `workspace.js` y `access.js` PASS.
- **Verificación independiente:** evaluación final y recheck acotado mediante `verify`. S1 y S2 PASS. S3 PASS por lectura estructural. La verificación visual integral de Fase 1 sigue reservada para la simulación conjunta acordada. No se ejecutaron pruebas de frontend ni suite global.

**Siguiente tarea elegible:** `T-UX-23-D`, Supervisión y reportes.

Risk: items 1, 2, 3, 4 y 6 (migración 051, activación pública y autorización por colegio, lector compartido de planillas, concurrencia e idempotencia y cobertura estática del frontend).

## Alta por volante familiar · 2026-12-03

- Aprobación «hazlo esto». Cada vínculo nuevo requiere el QR o el código impreso de un volante individual o emitido en lote. Se retiraron las altas manuales, la importación de apoderados y la acción de sumar hermanos desde Dirección.
- `.st-fam-dialog` recupera el margen automático que Tailwind Preflight restablece a cero. El selector aplica a Volantes, Editar contacto, Revocar vínculo y Revocar código.
- Cuatro casos HTTP reprodujeron la ausencia del rechazo explícito y pasaron con `410 FAMILY_FLYER_REQUIRED`. Pasaron seis regresiones, `npm run typecheck`, `node --check` de `families.js` y `git diff --check` acotado. En la primera reejecución se corrigió una expectativa de alta manual que ya no correspondía al contrato de revocación.
- Verificación independiente PASS. La revisión comprobó el despacho de las cuatro rutas a la respuesta `410`, los guardas y la salida anterior a la lectura del cuerpo y a la idempotencia. También comprobó el selector compartido de los cuatro diálogos y ambas referencias de recursos v5.
