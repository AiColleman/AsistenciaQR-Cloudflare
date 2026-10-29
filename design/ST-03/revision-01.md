# ST-03 — Revisión 01 de escritorio

**Estado:** REVIEW, pendiente de revisión y aprobación explícita del propietario.  
**Referencia:** `public/design/st-03/index.html`.  
**Base visual:** `public/landing/index.html` y el espacio institucional `public/design/st-00/revision-03.html`; paleta carmín y marfil, firma tipográfica y jerarquía de trabajo.  
**Alcance:** propuesta local de escritorio con datos ficticios. El propietario postergó móvil; esta revisión no acredita aceptación móvil ni funcional.

## Intención

Permitir que administración entienda la sección como grupo académico anual y el salón como asignación independiente. El año organiza el contexto; la tabla reúne las secciones y la asignación de ejemplo muestra turno y vigencia. El mismo salón aparece en turnos distintos para ilustrar la regla, sin inventar horarios. El panel de catálogos identifica años, niveles, grados, turnos, salones y puntos de ingreso.

Los controles superiores permiten revisar estados de carga, vacío, validación, duplicidad, salón ocupado, año cerrado, uso histórico, errores de conexión o servidor, sesión, permiso, conflicto y confirmación de ejemplo. Los diálogos son una demostración: no conectan a la API ni guardan datos. La confirmación de ejemplo está rotulada como tal; el sistema real debe esperar confirmación del servidor. La desactivación conserva historial y requiere revisión del impacto antes de una operación real.

## Fuentes y límites

- `prompts/stitch/ST-03.md`, `backlog/14_frontend.md` (T-UX-03-D), RF-SCH-01/02 en `docs/04_catalogo_de_requisitos.md` y contratos de estructura y asignación de salones.
- Sin datos reales de estudiantes, horarios ficticios, acceso real, permisos efectivos ni operaciones persistidas.
- Pendiente revisión del propietario; no integrar la propuesta hasta su aprobación explícita. No se abrió navegador ni se generaron capturas.
