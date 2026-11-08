# Evidencia — T-UX-05-D · Estudiantes y fotografía

Estado: **DONE**. El propietario aprobó la revisión vigente con «APRBADO IMPLEMENTALO». La integración y sus pruebas corresponden a T-UX-05-I.

## Alcance y referencia

El propietario pidió «HAZ EL PROTOTIPO» y señaló como estándar de calidad la pantalla de horarios creada a partir de Figma Make y refinada con él. Se usaron la referencia aprobada de ST-04, `prompts/stitch/ST-05.md`, RF-STU-01, RF-STU-02 y los contratos de estudiantes y fotografía. Se conservaron las cinco opciones existentes del menú.

El prototipo muestra búsqueda, listado, ficha, creación, edición, fotografía y desactivación con motivo. Contiene ejemplos ficticios y estados seleccionables para revisión; las acciones son temporales y no persisten ni envían información. La propuesta y sus límites están en [revisión 01](../../design/ST-05/revision-01.md).

## Comprobaciones realizadas

Antes de que el propietario indicara «NO CORRAS PRUEBAS», `node --check public/design/st-05/prototype.js` y una lectura estructural del HTML terminaron sin errores. El detector estático de diseño informó una advertencia de espaciado; se ajustó el CSS sin reejecutarlo. Después de la instrucción no se ejecutaron pruebas del prototipo. No se abrió navegador, no se generaron capturas y no se validaron visualmente escritorio, tablet ni móvil.

## Pendiente

Presentar la revisión al propietario y registrar su aprobación o correcciones. Las pruebas corresponden a la implementación posterior a la aprobación. El servidor local de revisión no acredita persistencia, permisos, validación de archivos ni disponibilidad productiva.

## Ajuste solicitado por el propietario — 2026-11-08

El propietario pidió una apariencia lista para producción, sin nombres de ejemplo, y controles separados para DNI y turno. Se retiraron los datos ficticios visibles y los controles de estados, y se agregaron los filtros solicitados. La pantalla está vacía y no está conectada; la integración de DNI y turno corresponde a la implementación posterior a la aprobación. No se lanzaron pruebas. Un hook de diseño instalado se activó automáticamente durante la edición. La revisión sigue pendiente.

## Aprobación para integración — 2026-11-08

El propietario indicó «APRBADO IMPLEMENTALO» tras revisar el diseño con buscador de DNI y filtro de turno. Esta aprobación cierra T-UX-05-D y autoriza la implementación de T-UX-05-I; no acredita funcionamiento de backend. Sin nuevas pruebas ni inspección automática del prototipo.
