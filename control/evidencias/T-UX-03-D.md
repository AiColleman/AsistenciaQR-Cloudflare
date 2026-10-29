# Evidencia T-UX-03-D — Estructura escolar y configuración

**Estado:** REVIEW.
**Fecha:** 2026-10-29.
**Alcance:** propuesta de escritorio; móvil postergado por el propietario.

El propietario aprobó ST-02 y pidió continuar: «ST-02 DALO POR APROBADO PARA CONINUAR CON LA SIGUIENE PANATALLA». Se preparó la revisión 01 de ST-03 en `public/design/st-03/`, con brief en `design/ST-03/revision-01.md`. Usa datos ficticios y separa grupo académico, salón, turno y vigencia; incluye selector de estados y diálogos demostrativos. No escribe datos ni conecta contratos reales.

La revisión de escritorio requiere aprobación explícita del propietario; no se afirma aprobación de ST-03. No se ejecutaron pruebas funcionales de integración, ya que es una maqueta sin backend. `node --check public/design/st-03/review.js` pasó; un lector HTML comprobó IDs únicos, destinos de diálogos y existencia de los recursos locales. `git diff --check` pasó. No se abrió navegador ni se generaron capturas. Integración T-UX-03-I pendiente de aprobación y dependencias.

Corrección de legibilidad: los encabezados de la tabla aumentaron de 10 a 11 px y se oscureció el pie. El detector estático de ST-03 no devolvió hallazgos tras registrar excepciones limitadas a esta página para Inter y Fraunces, heredadas de la referencia visual aprobada. Las excepciones están en la configuración local `.impeccable/config.json`, que no está versionada. No se comprobó la página en navegador ni se declara conformidad de accesibilidad integral.
