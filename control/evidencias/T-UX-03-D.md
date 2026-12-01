# Evidencia T-UX-03-D — Estructura escolar y configuración

**Estado:** DONE (escritorio).
**Fecha:** 2026-10-29.
**Alcance:** propuesta de escritorio; móvil postergado por el propietario.

El propietario aprobó ST-02 y pidió continuar: «ST-02 DALO POR APROBADO PARA CONINUAR CON LA SIGUIENE PANATALLA». Se preparó la revisión 01 de ST-03 en `public/design/st-03/`, con brief en `design/ST-03/revision-01.md`. Usa datos ficticios y separa grupo académico, salón, turno y vigencia; incluye selector de estados y diálogos demostrativos. No escribe datos ni conecta contratos reales.

La revisión de escritorio requiere aprobación explícita del propietario; no se afirma aprobación de ST-03. No se ejecutaron pruebas funcionales de integración, ya que es una maqueta sin backend. `node --check public/design/st-03/review.js` pasó; un lector HTML comprobó IDs únicos, destinos de diálogos y existencia de los recursos locales. `git diff --check` pasó. No se abrió navegador ni se generaron capturas. Integración T-UX-03-I pendiente de aprobación y dependencias.

Corrección de legibilidad: los encabezados de la tabla aumentaron de 10 a 11 px y se oscureció el pie. El detector estático de ST-03 no devolvió hallazgos tras registrar excepciones limitadas a esta página para Inter y Fraunces, heredadas de la referencia visual aprobada. Las excepciones están en la configuración local `.impeccable/config.json`, que no está versionada. No se comprobó la página en navegador ni se declara conformidad de accesibilidad integral.

## Encabezado lateral — 2026-11-05

El propietario indica «adelante, pero el lader no me esta gustando» y adjunta el encabezado de la propuesta. Se prepara revisión 02 en el mismo archivo, con brief `design/ST-03/revision-02.md`. Se corrige el `display:flex` heredado que colocaba I.E.P., nombre y descriptor en fila: composición vertical, nombre en dos líneas y alineación con el menú. Referencia CSS versionada para evitar mostrar la caché anterior.

Comprobaciones observadas: `node --check public/design/st-03/review.js` y `git diff --check` correctos; lectura HTML con IDs únicos, destinos de diálogos resueltos y recursos locales existentes; detector de layout sin hallazgos (`[]`). En la revisión de escritorio solicitada, el navegador mostró Revisión 02, el nombre completo en dos líneas y el descriptor debajo, dentro del lateral. No se probaron todos los estados por navegador ni móvil. No corresponde RED funcional para este ajuste de CSS; los diálogos y su JavaScript no cambiaron.

T-UX-03-D conserva REVIEW hasta aprobar explícitamente el encabezado revisado. T-UX-03-I sigue PENDING. Sin commit de este ajuste; no se inicia otra tarea. RDD global OFF verificado. Risk: none (CSS y marcado exclusivos de la propuesta ST-03).

## Aprobación y cierre — 2026-11-05

«estas trabajando bajo la metodologia odd de gentle ai verdad?, implemena esa pantalla» aprueba la revisión 02 mostrada y autoriza su integración. La maqueta y el encabezado corregido quedan aceptados para escritorio; móvil postergado. Las comprobaciones estructurales y de sintaxis anteriores son aplicables a los mismos archivos aprobados. No corresponde prueba funcional de backend al cierre de diseño. Próximo ID: T-UX-03-I, después del commit de este cierre.

Cierre de diseño versionado en `4d016e6`; integración posterior separada en `d296b4d`, con su propia evidencia T-UX-03-I.

## Estructura escolar · Revisión 03 · 2026-11-30

Marco editable de 1440 × 960 con secciones, ficha, catálogo de salones y flujo de asignación dentro de la misma vista. Usa datos ficticios, la identidad institucional y referencias de 21st para la tabla y el panel lateral. [Revisión en Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM?node-id=183-129) · [Brief](../../design/ST-03/revision-03.md).

Se verificaron el marco `183:129`, sus estados y las acciones de navegación. Se inspeccionó una captura del estado inicial en Figma. El borrador adelantado se retiró de la carpeta pública al recuperar la regla de Engram `1257` y `1261`.

El propietario aprobó la revisión con «integralo» y precisó el uso de la barra lateral actual, la configuración superpuesta con check tras guardar y el resaltado de filas. La revisión 03 queda `DONE` y habilita la actualización de T-UX-03-I.
