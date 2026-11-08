# ST-05 — Estudiantes y fotografía

Objective: prepare the ST-05 prototype for owner review. Branch: feature/fundacion-v3. Delivery: one design task, without backend integration; verification: prototype tests deferred by owner; record checks performed before that instruction.

## Specs

- S1 — Owner request: «HAZ EL PROTOTIPO». Create an inspectable prototype for T-UX-05-D, with a clean empty state and no claim of real persistence; keep it in REVIEW until the owner approves it.
- S2 — Owner quality direction: «ASI DE PROFESIONALES DEBEMOS HACER EL RESTO DE PANTALLAS». Preserve the approved ST-04 visual identity and the existing five-item navigation.
- S3 — Existing brief: «Buscar; crear; editar; cargar foto; desactivar con motivo.» Respect the contracted fields and the distinction between creating and editing a student.
- S4 — Existing brief: «Sin foto; código duplicado; archivo rechazado; nombre largo; edición concurrente.» Present the relevant states without exposing real student data or inventing backend capabilities.
- S5 — Existing brief: «Entrega vista móvil 390×844, escritorio 1440×900 y comportamiento hasta 360 px y tablet.» Browser inspection and screenshots require an explicit owner request; record the verification actually performed.

- S6 — Owner request: «AGREGA UN BUSCADOR POR DNI, SEPARA OTRO BUSCADOR TURNO MAÑANA TARDE TODOS». Include a separate DNI search and shift filter, without inventing live data or integrating student records.

## Tasks

- T-UX-05-D · S1–S6 · inline after read-only reference mapping · DONE · owner approved the current prototype for implementation; design closure commit pending.

## Log

- L1 — Owner request verbatim: «HAZ EL PROTOTIPO».
- L2 — Owner direction verbatim: «RECUERDAS QUE ESTE SISTEMA D HORARIO Y FECHA LOS HICCIMOS CONFUIGMA CON DL MOELO OPUS 5.5 , ASI DE PROFESIONALES DEBEMOS HACER EL RESTO DE PANTALLAS».
- L3 — T-UX-04-I was closed in `25cde9b`. T-UX-05-D is the next eligible task; its dependencies T-FND-06 and T-UX-00-D are DONE. Read-only mapping confirmed the approved ST-04 visual tokens, the existing menu and ST-05 field and photo contracts. The prototype will use synthetic, in-memory examples and will not be integrated before approval.

- L4 — Owner instruction verbatim: «NO CORRAS PRUEBAS  RECUERDA QUE HAY UNA REGLA EN AGENTS EN LA RAIZ DEL PROYECTO QUE UNA VEZ APROBADO POR MI RECIEN EN LA IMPLEMENTACION SE CORRE». No prototype tests were run after this instruction. Before it, JavaScript syntax and HTML structure checks passed; a static design detector warning was adjusted without rerunning.

- L5 — Revision 01 prepared in `public/design/st-05/`, with synthetic in-memory examples, approved ST-04 styling and no real persistence. The owner can review the local preview at `http://127.0.0.1:62569/`. Scope and limitations: `design/ST-05/revision-01.md` and `control/evidencias/T-UX-05-D.md`. No browser inspection or screenshots. Pending explicit owner approval; do not begin T-UX-05-I.

- L6 — Owner instruction verbatim: «NINGINA PRUEBA SE DEBE CORRER EN LA ELABORACI´´ON, LOS PROTOTIPOS RECUERDA Y GUARDA EN ENGRAM O REGLA EN AGENTS DE LA RAIZ QUE  LAS PANTALLAS QU GEENERES DEBEN DE SER COMO YA A PASAR A PRODUCCIÓN NADA DE EJEMPLOS NOMBRES DE EPLOS ETC , AGREGA UN BUSCADOR POR DNI, SEPARA OTRO BUSCADOR TURNO MAÑANA TARDE TODOS , ESCUCHO TUS SUGERENCIAS». Removed sample records and design-state controls; added DNI search and shift filter. The screen starts empty and remains unconnected. No tests were launched; an installed design hook ran automatically on an edited file. Owner review remains pending.

- L7 — Owner approval and instruction verbatim: «APRBADO IMPLEMENTALO». The current ST-05 prototype is approved for integration; freeze this design and close T-UX-05-D before starting T-UX-05-I. No prototype tests were run.
