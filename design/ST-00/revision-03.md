# ST-00 — Espacio de trabajo, revisión 03

Estado: **APPROVED**, aprobación explícita del propietario el 2026-10-27. Tarea: **T-UX-00-D**. Modo: **Operate**. Integración: **T-UX-00-I**.

Autorización: «no me gusta hay que mjorarlo mas , que sea brutal, profesional», seguida de revisión visual y sugerencias; «entonces nuevamente haces ?» autoriza esta nueva propuesta.

Prototipo: `/design/st-00/revision-03.html`. Mantiene identidad aprobada de landing/acceso y conserva las revisiones anteriores.

## Composición

Una sola cabecera protagonista, contexto compacto y área de trabajo blanca sobre marco marfil. Navegación borgoña más compacta. La sección, su estado pendiente y un acceso de navegación ocupan el contenido central; desaparece el segundo gran titular explicativo. Las reglas de puerta/aula siguen visibles sin competir con la tarea. La guía de componentes pasa a un desplegable secundario.

Perfil/estado siguen visibles en la franja de revisión; las asignaciones adicionales se despliegan cuando se necesitan. Los cuatro perfiles, sus ámbitos, los errores y la retirada de contexto al expirar/denegar reutilizan el modelo de ejemplo anterior. Los accesos solo navegan dentro del prototipo: cada módulo sigue pendiente de su tarea real; no hay API, sesión ni asistencia guardada.

## Interacción

Menú: transición de fondo y aparición breve de flecha, distinguiendo hover de selección. Botón de acceso: tono borgoña, flecha con recorrido de 2 px y respuesta al pulsar. Campos: cambio de borde al pasar el cursor o enfocar. Fila: resalta al interactuar con su botón, sin simular que toda la fila sea un enlace. «Alcance de este perfil» despliega la regla correspondiente.

Transiciones de 150–200 ms, foco visible y respuesta táctil. Hover se limita a dispositivos con puntero preciso. Con movimiento reducido se retira el desplazamiento, conservando feedback de color y foco. CSS nativo, sin dependencias nuevas.

## Comprobación y límites

Lectura estructural: IDs únicos, referencias DOM y recursos locales presentes; HTML/CSS/JS responden HTTP 200. Análisis de sintaxis JS y diffcheck correctos. No tests, build, commit, navegador ni capturas de este borrador; no se acredita verificación visual de 03. La inspección visual anterior corresponde a 02.

Archivos: `public/design/st-00/revision-03.html`, `revision-03.css`, `revision-03.js`. CSS hereda tokens/componentes de `revision-02.css`, que se conserva intacto.

Siguiente paso: revisión explícita del propietario antes de integrar T-UX-00-I. Risk: none; prototipo aislado, sin cambios de autenticación, permisos, contratos ni datos.

Corrección solicitada por el propietario: retirados del pie lateral la fotografía, «Guía de componentes» y «Un espacio para cada jornada». Se conserva la guía desplegable en el contenido principal. La captura del encabezado se revisó como referencia para la firma tipográfica en dos líneas, sin la cápsula MPB añadida, y descriptor secundario legible.

Encabezado aplicado tras «entonces ya palicalo»: «María Parado» / «de Bellido» en dos líneas Fraunces de 23 px, «Asistencia escolar» en Inter de 13 px, sin cápsula MPB y con divisor fino antes del menú. Esta aprobación corresponde al ajuste del encabezado del prototipo, sin habilitar integración real. Lectura estructural y recursos servidos comprobados; sin inspección visual automática.

Actualización 2026-10-27: «correlo para verlo visualmente, va ir ya sin logo». Mantener la firma tipográfica sin logo por decisión del propietario. Revisión servida HTTP 200 y abierta en el navegador integrado; una captura confirma la vista docente cargada sin logo. La revisión completa sigue pendiente de aprobación; no se cambiaron HTML/CSS/JS ni se ejecutaron tests o build.

Ajuste autorizado por «adelante», 2026-10-27: firma institucional con «I.E.P.» pequeño en Inter sobre el nombre, «María Parado» / «de Bellido» en Fraunces regular de 24 px con interlineado 1,25, descriptor de 13 px separado 16 px y divisor más tenue. Se mantienen fondo carmín, alineación izquierda y ausencia de logo. Solo modifica HTML/CSS de revisión 03; aceptación visual completa e integración siguen pendientes.

Verificación del ajuste: HTML/CSS servidos coinciden con los archivos locales y responden HTTP 200; estructura y diffcheck correctos. Hook de diseño sin hallazgos deterministas. Tests no aplicables a este ajuste tipográfico; sin build, commit ni inspección visual del nuevo encabezado.

Recuperación posterior: el propietario informa «no noto ningun cambio». Se reproduce CSS viejo incluso después de recargar el HTML. Versionada la URL de estilos con `?v=20261027-brand`; recarga y captura confirman el nuevo encabezado. Estilos computados: identificador Inter 11 px, nombre regular 24 px con interlineado 30 px y descriptor separado 16 px. Esta comprobación acredita carga actualizada, no aprobación del propietario.

Aprobación posterior: «mmm aplicalo de una ez por todas» y confirmación «si a nusro sistema, rapido» a la pregunta sobre integrar toda la pantalla en la aplicación real. Cierra el diseño T-UX-00-D y autoriza iniciar T-UX-00-I. La referencia aprobada conserva «I.E.P.», nombre en dos líneas, carmín y ausencia de logo; sus datos/controles demostrativos no son permisos ni datos del sistema real.
