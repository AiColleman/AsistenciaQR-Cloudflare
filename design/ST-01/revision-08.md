# ST-01 — Revisión 08: avisos con mayor presencia

Estado: **APROBADA**, integración registrada por separado. Fecha: 2026-10-20, America/Lima. Continuación de T-UX-01-I, sin iniciar otra tarea.

El propietario pidió «me parece que esos avisos deberian destacar mas , nose escucho tus suugerencias,» y autorizó la propuesta posterior con «hazlo rapido». La revisión visual de los cinco estados de la 07 fue solicitada expresamente antes de esta corrección.

[Vista local](http://127.0.0.1:47834/design/st-01/revision-08.html). Una pantalla con los mismos controles: aviso encima de los campos, superficie teñida, icono de 24 px y título de 20 px; errores/bloqueo con mayor contraste y carga más neutra. Se conserva la transición breve existente y la identidad aprobada. Sin tests ni builds del boceto; integración autorizada por la aprobación posterior. Las revisiones 06 y 07 permanecen intactas.

El ajuste de rótulos heredados menores de 11 px sigue pendiente de respuesta; esta revisión se limita al énfasis de los avisos. Sin commit, push, PR o despliegue.

Risk: none (maqueta aislada; sin cambios de autenticación, permisos o datos).

## Aprobación e integración

El propietario indicó «esta bien implemntalo» el 2026-10-20. Referencia HTML SHA-256 `BF01DA3964DC2439F662BD8614323EBD4B0A2E09E507B3DF7DCE1F770312ECCE`. Los cinco estados del boceto se revisaron visualmente antes de la aprobación. La integración conserva el mensaje público genérico para cuenta inactiva, como exige el contrato de identidad; no interpreta HTTP 403 como cuenta inactiva. Pruebas enfocadas de login, avisos y auth-http: 20/20 PASS; typecheck PASS. T-UX-01-I permanece REVIEW por las dependencias existentes.

Verificación de integración: copia temporal independiente, 20 pruebas del candidato, 12 de base y 14 grupos de escenarios PASS, sin bloqueos reproducidos. Tres escenarios quedaron como regresiones y la comprobación final fue 23/23 PASS; typecheck PASS. No se repitió inspección visual automática del acceso real.
