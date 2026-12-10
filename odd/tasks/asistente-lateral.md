# Asistente lateral de asistencia
Branch: feature/cloudflare-demo · Delivery: single-pr · Runner: focused backend / typecheck

## Specs
- S1: «una pantalla a la derecha, que se oculta y abre, asistente ia», «elimina de reportes eso de la ia».
- S2: «tambien debe mostrar numers al respoderte», «cual es el estudiante mas falton, tardon»; autorizar administración y mantener datos personales fuera del modelo.
- S3: «si pero adaptalo a nustro sitema»; usar diseño Figma aprobado y datos disponibles.

- S4: «Preguntas de seguimiento», «Gráficos conversacionales», «Detalle al tocar una cifra»; autorizados mediante «adelante».

## Tasks
- [x] T1 S2: consultas por estudiante autorizadas y comparación de períodos; inline, commit b92f3e7. RED→GREEN HTTP; revisor independiente confirmó aislamiento, calendario, exenciones, anonimato ante el modelo y guardas de fechas.
- [x] T2 S1-S3: panel lateral para ADMIN con historial de sesión, filtros, cifras, ranking y gráfica; bloque IA retirado de Reportes; inline.
- [x] T3 S1-S3: 15 pruebas backend enfocadas PASS, typecheck PASS y revisión independiente de SQL, roles, fechas y privacidad PASS; sin navegador, pruebas frontend ni verificación de despliegue. Entrega en el commit de integración.

- [x] T4 S4: detalle autorizado del ranking; inline; RED→GREEN HTTP, typecheck y verificación independiente PostgreSQL local PASS.
- [x] T5 S4: seguimientos por nivel/mes y gráfica semanal; inline; RED→GREEN backend, typecheck y verificación independiente PASS.
- [x] T6 S4: verificación enfocada y entrega; sin pruebas frontend ni navegador, según instrucción del propietario.

## Log
- L1: «una pantalla a la derecha, que se oculta y abre, asistente ia, agrega esas cosas mas y elimina de reportes eso de la ia, que cosas mas podria audar la ia».


- L2: Figma node 536:792 aprobado: «si pero adaptalo a nustro sitema». Datos nominales se calculan solo en servidor para ADMIN; ausencia es jornadas cerradas sin ingreso, no falta de aula. Rangos con palabras temporales se validan y períodos anteriores son de igual duración. No se envían nombres al modelo.

- L3: Período anterior de igual duración, semana pasada y mes pasado completos se muestran con fechas y jornadas; seguimientos admitidos por frases específicas, sin enviar historial o identidades al modelo. Gráfico diario con valores exactos. Consultas individuales limitadas a ADMIN y separadas por año; los resultados de Puerta sin ingreso se limitan a jornadas cerradas sin exención ni revisión. La falta de Puerta no implica falta de aula. Validación de fechas explícitas corregida RED→GREEN; verificador reexaminó hoy/semana/mes y períodos anteriores, incluyendo año nuevo y año bisiesto. Figma existente 536:792 aprobado. 21st agotó el límite de código gratuito; diseño adaptado de la referencia seleccionada sin pago. Riesgo: 2/3 (datos nominales y API), verificación independiente PASS. No se probaron tiempos en Cloudflare ni interfaz visual.

- L4: «adelante» para los seguimientos, gráficos por período y detalle que respalda las cifras. Mantener identidades fuera del modelo.

- L5: Detalle nominal revalida sesión, rol y MFA dentro de la transacción. Verificado con datos sintéticos, dos colegios y años, conteo y exenciones; sin datos remotos.

- L6: T4 commit dd55e72. T5 consultas por nivel y mes previo; gráfica semanal usa la métrica consultada. Backend: 14 pruebas aprobadas; typecheck PASS. Verificación independiente detectó y confirmó corrección de la métrica y fechas. No se verificó interfaz visual ni despliegue.
