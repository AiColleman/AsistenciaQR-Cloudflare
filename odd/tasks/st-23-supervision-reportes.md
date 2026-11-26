# ST-23 · Supervisión y reportes

Objetivo: integrar Supervisión y reportes para Administración, pantalla 5 de 6 de Fase 1 (`DEC-20`, `DEC-22`).
Rama: `feature/fundacion-v3`. Entrega local por unidad. Verificación de backend enfocada, tipos y seguridad independiente.

## Specs

- S1 · «entonces comos eria esa pantalla  bien detallado dime, recuerda nada generico, profesional  que sorprenda». Diseñar las vistas operativas de Puerta y Aula por sección, con pendientes accionables y detalle lateral.
- S2 · «haber generalos». Preparar una revisión local de `ST-23` en un solo prototipo con estados seleccionables, datos sintéticos, justificaciones y correcciones con revisión, y exportación CSV/PDF de ejemplo.
- S3 · `T-UX-23-D`, `DEC-20`, `DEC-22` y `DEC-18`. Aplicar la identidad visual aprobada, separar un fallo de consulta de los pendientes y del cero real, y mostrar «No registrado» al cerrar Aula con registros incompletos. El cierre de diseño requiere aprobación explícita del propietario.
- S4 · «pues es muy pobre si es el dashboard, por ejemplo puerda debe nose mostrarse la fecha o un claendario, ver en tiempo real cuantos se estna registrando y cuantos faltan, nose digo no, tu propuestas anteriores son muy basicos». Mostrar en Puerta la fecha, el avance de ingresos frente a los estudiantes esperados y los pendientes. Demostrar la actualización con llegadas sintéticas.
- S5 · «nose como puerta y aula estan por separd y son idependientes yo opino que debe de ser ambos por separado, es posible uqe la escuela solo escoja puerta y no salon , que me recomiendas sabiendo eso». Presentar cada control en una vista y ofrecer ejemplos con ambos habilitados y con un solo control, según DEC-20.
- S6 · «los filtros tambien deberian mostarra nivel hay primaria y secundaria, el turno me parece reduntande se sabe que primaria es turno mañana y secundaria es tarde tambien al escoger por estos filtros debe mostrara las seccioes automaticamente de cada nivel y al escoger cada nivel se ve en tiempo real por cada seccion cuantos se estan registrando». Elegir el nivel, derivar el turno de la muestra y actualizar sus secciones y sus conteos.
- S7 · «mas adelante lo mejoramos , implementalo o integralo». Integrar la revisión 02 aprobada en Asistencia para `ADMIN`. Consultar Puerta y Aula por fecha, nivel y sección según los controles activos del colegio. Mostrar el padrón, registros, pendientes y hora de consulta, con estados independientes de carga, vacío y error. Conectar el detalle, la revisión de solicitudes y los reportes a las operaciones autorizadas del sistema.

## Tasks

- [x] `T-UX-23-D` · S1–S6 · Inline · `DONE`. Revisión 02 aprobada por el propietario y registrada en `35aaf7d`.
- [x] `T-UX-23-I` · S1–S7 · Inline · `DONE`. Integración `38d769a` de la revisión 02 en la aplicación y verificación independiente PASS. Mapa de contratos y verificación delegados.

## Log

- L1 — 2026-11-25. El propietario autoriza generar el diseño: «haber generalos». El cierre anterior de `T-UX-10-I` está registrado en `58743e4` y `229b11e`. La tarea actual se limita al diseño de `ST-23`.
- L2 — 2026-11-25. Revisión 01 en `public/design/st-23/`. Matriz por turno y nivel, fallo de consulta por canal, detalle lateral, comparación de corrección, justificación independiente y alcance de CSV/PDF simulado. Lectura estructural y sintaxis correctas. Vista y recursos servidos por HTTP 200. [Brief](../../design/ST-23/revision-01.md) y [evidencia](../../control/evidencias/T-UX-23-D.md). Continuación: aprobación explícita antes del commit de diseño y de `T-UX-23-I`.
- L3 — 2026-11-25. Se retiraron los iconos decorativos sobre los títulos de Acceso restringido y Sin resultados. La comprobación de Impeccable terminó sin hallazgos.
- L4 — 2026-11-25. El propietario pide mejorar el tablero: «pues es muy pobre si es el dashboard, por ejemplo puerda debe nose mostrarse la fecha o un claendario, ver en tiempo real cuantos se estna registrando y cuantos faltan, nose digo no, tu propuestas anteriores son muy basicos». Revisión de la maqueta de `T-UX-23-D`, con los controles activos de DEC-20 y actualización simulada.
- L5 — 2026-11-25. El propietario precisa el filtro: «los filtros tambien deberian mostarra nivel hay primaria y secundaria, el turno me parece reduntande se sabe que primaria es turno mañana y secundaria es tarde tambien al escoger por estos filtros debe mostrara las seccioes automaticamente de cada nivel y al escoger cada nivel se ve en tiempo real por cada seccion cuantos se estan registrando».
- L6 — 2026-11-25. Revisión 02 con calendario, secciones dependientes del nivel, avance e ingresos recientes simulados en Puerta, y vistas por control activo. Sintaxis, lectura estructural, Impeccable y entrega local HTTP verificados. [Brief](../../design/ST-23/revision-02.md) · [Evidencia](../../control/evidencias/T-UX-23-D.md). Próximo punto: aprobación de la revisión 02.
- L7 — 2026-11-25. El propietario autoriza la integración con «mas adelante lo mejoramos , implementalo o integralo». Se cierra la revisión 02 de diseño y queda elegible `T-UX-23-I`.
- L8 — 2026-11-25. `T-UX-23-D` cerrado en `35aaf7d`. Se inicia `T-UX-23-I` al verificar sus dependencias. La configuración global de revisión por recibo está desactivada. La tarea conserva la verificación independiente de seguridad.
- L9 — 2026-11-25. Se conectaron la aplicación, las consultas independientes de Puerta y Aula, las decisiones versionadas y los archivos CSV/PDF. Las pruebas enfocadas de API y PostgreSQL local, tipos y sintaxis pasaron. [Evidencia de integración](../../control/evidencias/T-UX-23-I.md). A continuación, verificación independiente y commit de la tarea.
- L10 — 2026-11-25. La verificación independiente se cerró en PASS al confirmar la sesión determinista y el detalle de sustitución de estudiante. En PostgreSQL local, 2/2 verificaciones de ST-23. Integración cerrada en `38d769a` y `T-UX-26-D` elegible.
