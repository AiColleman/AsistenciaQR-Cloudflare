# Horario de Aula y modo solo Puerta
Branch feature/fundacion-v3 · Delivery exception-ok · Runner Vitest (focused backend) and typecheck.
Aula window and cutoff first, then school-level navigation and on-demand UI. Local changes only.

## Specs
- S1. "ENTONCES CONTROL DE AULA TAMBIEN QUE TENGA HORA DE INICIO Y FIN" and "ADMINISTRADOR NO TENDRIA QUE INTERVENIR EN NADA SOLO CONFIGURACIÓN DE HORASRIOS, SI EL DOCENETE NO LO CERRO Y LLEGA LA HORA DEL FIN DE SISTEMA HASTA DONSE SE PPASO LISTA SE GUARDA  Y SE MARCA NOCE CERRO". Provide Dirección a schedule per shift, limit starting and recording in Aula by server time, keep confirmed marks, and show an incomplete uncanceled list as “No se cerró” when its window expires. Manual closing stays available during the window. Preserve one list per section/day and existing reports/history.
- S2. "E IMPLEMENTA ESO DE APGAR EL AULA, ME REFERIA SI AL IMPLENTAR ESO DE OCULTAR Y APARECER EL SISTEMA SE HARA LENTO?" and "SE PODRIA HACER DESAPRECER TODO EL FRONTEND DE AULA, MENOS EL SIDEBAR DE LA BARRA ZQUIERDA ... Y CUANDO LOA CTIVO APRECE TODO DE AULA". Apply the school switch to Aula navigation, views and subviews across roles, keep the shared shell and reactivation action, and defer the Aula screens until needed. Preserve data and explain the performance impact with evidence.

## Tasks
- T1 · S1 · inline after bounded map · RED and GREEN observed, independently verified
- T2 · S2 · pending T1 · inline after scope check · verify and commit

## Log
- L1. ENTONCES CONTROL DE AULA TAMBIEN QUE TENGA HORA DE INICIO Y FIN Y IMPLEMENTA ESO DE APGAR EL AULA, ME REFERIA SI AL IMPLENTAR ESO DE OCULTAR Y APARECER EL SISTEMA SE HARA LENTO?
- L2. The owner explicitly authorizes implementing both previously described behaviors. Historical DEC-17 is superseded for availability windows. Fixed marks and the independent Puerta operation are in scope for compatibility. HEAD is 72c24ec; unrelated working-tree edits must be preserved. Forecast about 450–650 authored lines delivered in two logical work units.
- L3. T1 pins the shift deadline when a section starts. The server makes the elapsed session read-only while retaining confirmed marks and leaves unmarked students pending. A shift without a configured window keeps its existing manual operation. Migration 054 applied to isolated QA. Observed RED before implementation. GREEN: 38 calendar/start/confirmation checks and 54 affected rectification, closure, transfer, reopen and report checks. Typecheck passed. Independent T1/S1 verification passed with five cutoff boundary assertions. Native review is disabled.
