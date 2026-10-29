# ST-02 — Invitación, recuperación y verificación adicional

Rama `feature/fundacion-v3` · diseño de escritorio aprobado y cerrado; integración posterior y móvil postergado.
Estrategia: `single-pr`, una sola unidad de diseño `T-UX-02-D`; comprobaciones de sintaxis/estructura, sin pruebas funcionales de identidad ni build de la maqueta.

## Specs

- **S1:** «ESTA BIEN DISEÑALO PRIMERO, ECUENRDA QE ETESMOS HACIENDO NADA GENERICO, QUE SE PROFESIONAL,  QUE IMPACTE Y SEA BRUTAL». Crear propuesta de ST-02 fiel a la identidad aprobada y presentarla para revisión; no integrar sin aprobación.
- **S2:** «otro nada de movil despues ya ultimo cuando integremos web hai talvez se revise a movil por el momneto no». Diseñar y revisar solo escritorio; móvil queda postergado, sin declarar pruebas.
- **S3:** Según `prompts/stitch/ST-02.md`, representar invitación, recuperación y MFA con estados de invitación vencida/usada, código inválido, correo no recibido, respuesta genérica y recuperación asistida; considerar carga, errores y éxito como muestras etiquetadas, nunca como operaciones reales.
- **S4:** Utilizar contenido sintético sin secretos ni datos de menores, marca sin logo y controles de revisión en una sola maqueta; no tocar el acceso real ni el backend.

## Tasks

- **T-UX-02-D** · S1–S4 · inline · DONE · commit `4dee754`; revisión 01 de escritorio aprobada; sintaxis, recursos, IDs y aislamiento comprobados. Integración separada.

## Log

- **L1 — petición, 2026-10-27:** «ESTA BIEN DISEÑALO PRIMERO, ECUENRDA QE ETESMOS HACIENDO NADA GENERICO, QUE SE PROFESIONAL,  QUE IMPACTE Y SEA BRUTAL».
- **L2 — límite vigente:** «otro nada de movil despues ya ultimo cuando integremos web hai talvez se revise a movil por el momneto no». Sin navegador o capturas salvo solicitud explícita.
- **L3 — dirección:** continuidad con la landing y ST-01 aprobada, sin logo; jerarquía editorial institucional y formularios despejados, estados de muestra claramente identificados. El resultado no habilita correo, invitaciones, recuperación ni MFA reales.
- **L4 — propuesta:** `public/design/st-02/index.html`, `st02.css` y `st02.js`; cinco vistas con selector de estados, contenido sintético y ninguna petición o escritura de identidad. `design/ST-02/revision-01.md` y `control/evidencias/T-UX-02-D.md` conservan alcance y límites. T-UX-02-D queda REVIEW hasta aprobación explícita. Sin navegador, capturas, móvil, build o suites del boceto.
- **L5 — comprobación:** `node --check public/design/st-02/st02.js` correcto; cinco vistas, IDs únicos, recursos locales existentes y script sin API de red o almacenamiento verificados estructuralmente. `http://localhost:3000/design/st-02/index.html` respondió HTTP 200. No se presume funcionamiento real ni aprobación visual. Próximo paso: revisión del propietario de escritorio.
- **L6 — petición y aceptación, 2026-10-27:** «ESTA BIEN GUARDA EN NEGRAM PARA MAS TARDE IMPLEMENTARLO». El propietario acepta la revisión 01 de escritorio y pide guardar el punto; no se inicia integración. Móvil sigue postergado. Cierre y commit de T-UX-02-D pendientes; T-UX-02-I sigue PENDING.
- **L7 — continuación, 2026-10-28:** «okey adelante». Se retoma el cierre pendiente de T-UX-02-D; referencia aprobada sin cambios visuales. Exploración delegada de requisitos por exceder el presupuesto de lectura; registros editados inline, sin delegar escritura. Los registros de aprobación y brief se concilian con la aceptación explícita. La unidad ya preparada contiene más de 400 líneas, principalmente CSS del diseño aprobado; se conserva completa para que sea revisable sin fragmentar sus recursos. Sin PR, push o despliegue.
- **L8 — evidencia de cierre, 2026-10-28:** `node --check public/design/st-02/st02.js` correcto; comprobación estructural de IDs únicos, recursos locales y ausencia de APIs de red/almacenamiento PASS. Pruebas de identidad: no aplicables a la maqueta; no se inventa RED/GREEN. Sin navegador, capturas, revisión móvil, build o suite global. RDD OFF global comprobado con `gentle-ai review mode status`. Risk: none; solo diseño demostrativo y trazabilidad, sin cambios en autenticación real.
- **L9 — cierre y continuación exacta:** commit `4dee754` (`design(auth): save approved ST-02 desktop flows`), 699 inserciones y 4 eliminaciones; `git diff --cached --check` correcto. Siguiente ID elegible T-UX-02-I, con T-FND-04, T-IAM-02, T-IAM-04 y T-UX-00-I ya DONE. T-UX-01-I sigue REVIEW para validación final de escritorio y no es dependencia de T-UX-02-I. No iniciar otra tarea antes de completar este cierre de diseño.
