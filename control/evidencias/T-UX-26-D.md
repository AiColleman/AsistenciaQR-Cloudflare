# T-UX-26-D · Portal familiar

- **Fecha** 2026-11-26
- **Estado** DONE
- **Revisión vigente** 04
- **Alcance** Diseño local ST-26, pantalla 6 de 6 de DEC-20, bajo el alcance de consulta de DEC-23.
- **Dependencias** T-FND-06, T-UX-00-D y cierre de T-UX-23-I verificados en el control de implementación.
- **Aprobación** El propietario aprobó explícitamente la Revisión 04 para integración el 2026-11-26 («entonces adelnte», confirmando el cierre de `T-UX-26-D` e inicio de `T-UX-26-I` con cierre de sesión en barra lateral, meses/resumen dinámico real y datos de contacto fieles al backend).

## Entrega de la revisión 01

- [Maqueta local](http://127.0.0.1:47838/design/st-26/index.html) con Hoy, calendario, historial y datos propios de consulta familiar.
- [Brief y enlaces directos](../../design/ST-26/revision-01.md) con la identidad del colegio, la ficha de fecha animada y las variantes.
- [Código de la maqueta](../../public/design/st-26/index.html), [estilos](../../public/design/st-26/styles.css) y [comportamiento](../../public/design/st-26/prototype.js).
- [Seguimiento de la tarea](../../odd/tasks/st-26-portal-familiar.md).

Los registros y horarios son sintéticos. La configuración de ejemplo permite consultar Puerta y Aula juntos o cada control de forma independiente. El historial distingue la sección que correspondía a cada fecha. El calendario diferencia la matrícula futura, los días sin clases, la falta de datos y el cierre de Aula sin registro.

## Comprobaciones de la revisión 01

| Comprobación | Resultado |
| --- | --- |
| `node --check public/design/st-26/prototype.js` | Sintaxis válida. |
| Lectura estática de HTML, JavaScript y CSS | Cuatro identificadores de HTML distintos, tres referencias locales resueltas, 18 estados únicos y dos configuraciones de control. Se comprobó la presencia de la regla móvil y la consulta de movimiento reducido en el código. |
| `impeccable detect --json` en los tres archivos de la maqueta | Sin hallazgos tras registrar `cream-palette` como excepción circunscrita a `public/design/st-26/index.html`. El fondo marfil `#FFF7F1` está aprobado en [Decisiones frontend](../../design/frontend-decisions.md). |
| Peticiones HTTP al servidor local `127.0.0.1:47838` | HTTP 200 para los 20 enlaces de la revisión y ambos recursos locales. Comprueba su entrega, sin ejecutar el JavaScript en navegador. |

Pruebas de backend no aplicables al alcance de diseño. La revisión en navegador y la comprobación del movimiento quedan pendientes de la revisión visual del propietario. Commit pendiente de aprobación.

## Revisión 02

El propietario pidió un banner lateral y un nuevo color y forma para el calendario. La [revisión 02](../../design/ST-26/revision-02.md) coloca la fachada y la navegación en el banner borgoña. El calendario usa una cuadrícula continua en blanco y rosa suave, con la selección en borgoña. El banner se ubica arriba en pantallas angostas. La maqueta se sirve en la [misma ruta local](http://127.0.0.1:47838/design/st-26/index.html).

| Comprobación | Resultado |
| --- | --- |
| `node --check public/design/st-26/prototype.js` | Sintaxis válida. |
| Inspección estática de HTML, CSS y JavaScript | Referencias de navegación y recursos locales resueltas. Verificadas la estructura de siete columnas, la regla de apilado y las referencias de movimiento reducido. |
| `impeccable detect --json` | Sin hallazgos en los archivos del prototipo. |
| HTTP local | HTTP 200 para la entrada, la hoja de estilos, el script y la foto institucional. |

Pruebas funcionales y revisión de render no aplicadas en esta revisión. La aprobación visual y el commit de diseño siguen pendientes.

## Revisión 03

El propietario precisó «no pues un banner como el de administrador». La [revisión 03](../../design/ST-26/revision-03.md) adapta la barra institucional de Administración a los accesos familiares. La barra de escritorio mide 232 px y ocupa el alto de la página. En móvil, se despliega debajo de la cabecera con un control que informa el estado abierto o cerrado.

| Comprobación | Resultado |
| --- | --- |
| `node --check public/design/st-26/prototype.js` | Sintaxis válida. |
| Lectura estática de HTML, CSS y JavaScript | Ancho y color cotejados con Administración. Identificadores, destino del botón de menú, punto de quiebre y recursos locales comprobados. |
| `impeccable detect --json` | Sin hallazgos en la versión final. |
| HTTP local | HTTP 200 para la entrada y ambos recursos locales de la revisión 03. |

La revisión visual queda pendiente de aprobación. Pruebas funcionales de backend no aplicables a esta revisión de diseño.

## Revisión 04

El propietario autorizó adaptar su HTML de referencia con «aja con esos aplicalo, y muestrame el prototipo». Se preparó una versión con datos sintéticos y con las cuatro vistas del diseño. El nuevo Historial usa un calendario por meses. Las marcas P y A distinguen Puerta y Aula con mayor tamaño y contraste. Mis datos conserva el contacto propio y los estudiantes vinculados. La ficha diaria usa notas públicas y «Cambio de sección» para el paso de 2.º A a 2.º B. Los modos de demostración están al pie de la página. [Brief y enlaces](../../design/ST-26/revision-04.md).

| Comprobación | Resultado |
| --- | --- |
| `node --check public/design/st-26/prototype.js` | Sintaxis válida. |
| Lectura estática de HTML y JavaScript | 20 rutas de revisión, referencias a identificadores resueltas y controles de demo fuera de la barra. Datos de contacto sintéticos y notas de alcance familiar. |
| `impeccable detect --json` | Sin hallazgos tras ajustar tamaño y espaciado. |
| HTTP local | HTTP 200 para la entrada, sus dos recursos y los enlaces de Historial, Mis datos y detalle. |
| Presentación de la maqueta | Se abrió Hoy en el navegador integrado. Mostró la jornada y la semana de ejemplo. |

Aprobación explícita registrada el 2026-11-26 («entonces adelnte»). Pruebas de backend no aplicables al alcance de diseño.

**Risk:** none. Maqueta local con datos sintéticos.

**Continuación.** `T-UX-26-D` cerrada en `DONE`; se inicia `T-UX-26-I` en tarea y commit separados.
