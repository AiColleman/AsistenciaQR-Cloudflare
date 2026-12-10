# Asistente lateral de asistencia
Branch: feature/cloudflare-demo · Delivery: single-pr · Runner: focused backend / typecheck

## Specs
- S1: «una pantalla a la derecha, que se oculta y abre, asistente ia», «elimina de reportes eso de la ia».
- S2: «tambien debe mostrar numers al respoderte», «cual es el estudiante mas falton, tardon»; autorizar administración y mantener datos personales fuera del modelo.
- S3: «si pero adaptalo a nustro sitema»; usar diseño Figma aprobado y datos disponibles.

## Tasks
- [x] T1 S2: consultas por estudiante autorizadas y comparación de períodos; inline. RED→GREEN HTTP; revisor independiente confirmó aislamiento, calendario, exenciones, anonimato ante el modelo y guardas de fechas.
- [ ] T2 S1-S3: panel de chat, filtros, cifras y gráficas; inline.
- [ ] T3 S1-S3: comprobación enfocada, seguridad y entrega; inline.

## Log
- L1: «una pantalla a la derecha, que se oculta y abre, asistente ia, agrega esas cosas mas y elimina de reportes eso de la ia, que cosas mas podria audar la ia».


- L2: Figma node 536:792 aprobado: «si pero adaptalo a nustro sitema». Datos nominales se calculan solo en servidor para ADMIN; ausencia es jornadas cerradas sin ingreso, no falta de aula. Rangos con palabras temporales se validan y períodos anteriores son de igual duración. No se envían nombres al modelo.
