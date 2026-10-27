# ST-00 — Espacio institucional, revisión 02

Estado: **REVIEW**, pendiente de aprobación explícita. Tarea: **T-UX-00-D**.
Solicitud del propietario: «aya entonces adelante», al proponer retomar ST-00 después del acceso.

Propuesta: `/design/st-00/revision-02.html`. Conserva la identidad aprobada de la landing y el login: carmín, marfil, perla, Fraunces e Inter. Navegación lateral institucional, contexto de trabajo visible, tablas abiertas y avisos con icono, título y recuperación. Los controles de revisión están siempre visibles; permiten cambiar entre los cuatro perfiles y sus estados de ejemplo.

El modelo demostrativo de la revisión 01 conserva roles, asignaciones y contexto compatible al navegar. Esta revisión cambia su presentación y la fecha ficticia al 20 de octubre de 2026. Los permisos, la sesión y los módulos reales no se implementan aquí. Puerta y aula siguen independientes; pendiente no equivale a ausencia.

Archivos nuevos: `public/design/st-00/revision-02.html`, `revision-02.css` y `revision-02.js`. Revisión 01 y acceso aprobado preservados.

Verificación del borrador: lectura estructural de IDs, referencias y recursos locales. Sin tests, build, commit ni inspección visual antes de la revisión del propietario. Las pruebas históricas de revisión 01 no se presentan como prueba de revisión 02.

Próximo paso: revisión del propietario; integrar T-UX-00-I únicamente después de aprobación explícita. Risk: none; propuesta aislada, sin API, almacenamiento ni escrituras de negocio.

Triage del hook: retirado el borde lateral de 4 px del aviso. Fraunces, Inter y marfil conservados por la identidad aprobada en `design/frontend-decisions.md`; excepciones del detector limitadas a los archivos de esta revisión. Sin inspección visual ni tests adicionales.
