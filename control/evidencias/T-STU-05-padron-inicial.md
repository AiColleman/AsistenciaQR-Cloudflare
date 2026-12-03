# T-STU-05 — Padrón inicial y fecha del año

Autorización del propietario: «integralo engotnces», 2026-12-03. Seguimiento único en [T1 y T2](../../odd/tasks/padron-inicial-fecha-ano.md). T1 quedó en `83bdfd3`; T2 completa la reconciliación del ensayo y la recarga de planes vacíos.

La carga inicial sin fecha propia conserva procedencia `YEAR_START`. Un ajuste del inicio alinea únicamente matrículas creadas por filas confirmadas con ese origen. Las fechas explícitas posteriores se conservan. La vista previa inicial debe regenerarse si cambió el inicio. Los resúmenes ya confirmados mantienen su respuesta. Una lista fijada de Puerta o Aula impide el ajuste automático.

La revisión independiente reprodujo una carrera con la materialización de Aula. Se corrigió tomando el bloqueo compartido de estructura y resolviendo de nuevo el año antes de fijar listas. Los planes vacíos nunca iniciados mantienen su ID y recargan su padrón bajo el mismo bloqueo. La recarga concurrente se resuelve con un único cambio de versión.

## Comprobaciones observadas

- RED previo en tres reglas iniciales. Primer GREEN de 48 casos en importación, estructura y la nueva regla.
- RED de dos casos de contención, luego seis casos de la característica en GREEN. Regresión de listado de Aula: nueve casos en GREEN.
- RED de dos casos de recarga de planes vacíos, luego ocho casos de la característica en GREEN. Regresiones afectadas de listado y tablero: quince casos en GREEN.
- `npm run typecheck` pasó. Un primer error de propiedad de entrada en el test fue corregido antes del resultado válido.
- Sondas independientes de contención, selección parcial, replay y recarga concurrente pasaron en PostgreSQL aislado, puerto 55438. Fueron ejecutadas sin cambios por el orquestador tras el timeout de conexión del verificador. Los verificadores leyeron el resultado y emitieron PASS. La segunda sonda conservó un solo plan, estado PLANNED sin responsable y cero resultados de asistencia.
- Sin pruebas de frontend, inspección visual, suite global ni escaneos físicos.

## Reconciliación local

Se probó la procedencia exacta de 810 matrículas activas, versión inicial, creadas por el lote confirmado `54c6a3a3-8964-4245-a67e-15ad85c2f8f9`. El año estaba abierto desde 2026-12-01; las matrículas seguían fechadas 2027-03-15. No había padrones fijados ni resultados de asistencia de ese año.

La transacción revalidó al administrador del lote, tomó el bloqueo de estructura, comprobó las 810 identidades y ajustó la fecha a 2026-12-01. Los 80 planes generados vacíos conservaron su identidad y quedaron preparados para recarga. Resultado de elegibilidad al 2026-12-03: 480 Primaria y 330 Secundaria. Se compararon huellas de matrículas anteriores, credenciales QR, padrones fijados y resultados: sin diferencias. `commit_summary` original se conservó.

Auditoría `INITIAL_ROSTER_ALIGNED`, clave `initial-roster:54c6a3a3-8964-4245-a67e-15ad85c2f8f9:2026-12-01`, conserva los datos previos necesarios para revisar o compensar la operación. Una repetición devolvió `replay=true` sin nuevas escrituras. La ruta local `/access` respondió HTTP 200. No se modificaron interruptores ni horarios y no se generaron asistencias o faltas.

Risk: items 1, 3, 4 — fechas persistidas, comportamiento compartido y concurrencia. Verificación independiente PASS. Revisión nativa desactivada por preferencia global; no se inició. Siguiente paso: continuar los pasos 5 y 6 del ensayo familiar y de Puerta.
