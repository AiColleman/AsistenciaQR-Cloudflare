# 01. Casos de aceptación por requisito

Estos casos son especificaciones. Estado inicial: NO EJECUTADOS. El agente los transforma en pruebas del producto y vincula evidencia. Cada negativo incluye comprobación de ausencia de efectos secundarios indebidos.

## TC-IAM-01-P

Requisito: RF-IAM-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para autenticación y sesión individual; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Usuario válido accede a su contexto; logout revoca acceso posterior.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-01-N

Requisito: RF-IAM-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para autenticación y sesión individual; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Credencial inválida/cuenta desactivada no obtiene fichas ni resultados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-02-P

Requisito: RF-IAM-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para invitación y recuperación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Invitación vigente vincula cuenta prevista y queda consumida.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-02-N

Requisito: RF-IAM-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para invitación y recuperación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reutilizar token o recuperar cuenta mediante código de alumno no concede acceso.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-03-P

Requisito: RF-IAM-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para roles, grants y revocación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Docente autorizado opera solo su sección en la vigencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-03-N

Requisito: RF-IAM-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para roles, grants y revocación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Grant vencido o rol alterado en cliente no autoriza confirmar.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-04-P

Requisito: RF-IAM-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para mfa y recuperación privilegiada; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Acción administrativa exige nivel autenticado requerido.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-IAM-04-N

Requisito: RF-IAM-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para mfa y recuperación privilegiada; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Sesión sin MFA no modifica roles; recuperación no elimina controles por autoservicio inseguro.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-01-P

Requisito: RF-SCH-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para estructura escolar anual; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Primaria mañana y secundaria tarde mantienen catálogos separados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-01-N

Requisito: RF-SCH-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para estructura escolar anual; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Año inválido o sección duplicada no se guarda.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-02-P

Requisito: RF-SCH-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para aulas físicas y uso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Un salón admite grupos distintos mañana y tarde sin mezclar asistencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-02-N

Requisito: RF-SCH-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para aulas físicas y uso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Dos grupos no ocupan el mismo salón en vigencias/turnos incompatibles.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-03-P

Requisito: RF-SCH-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para horarios versionados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Nueva versión afecta jornadas futuras y deja ejemplos de límites.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-03-N

Requisito: RF-SCH-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para horarios versionados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambio de horario no recalcula historia ni permite apertura posterior al cierre.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-04-P

Requisito: RF-SCH-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para calendario y suspensiones; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Día suspendido no aumenta faltas y conserva registros anteriores con motivo.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-04-N

Requisito: RF-SCH-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para calendario y suspensiones; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Excepciones contradictorias de igual precedencia se rechazan.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-05-P

Requisito: RF-SCH-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para docentes, tutores y reemplazos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reemplazo obtiene acceso solo en fechas/secciones autorizadas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SCH-05-N

Requisito: RF-SCH-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para docentes, tutores y reemplazos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Docente sin asignación no inicia una sección ajena.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-01-P

Requisito: RF-STU-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para gestión de estudiantes; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Desactivar impide nuevos registros y conserva consulta histórica autorizada.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-01-N

Requisito: RF-STU-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para gestión de estudiantes; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Código duplicado y edición obsoleta se rechazan.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-02-P

Requisito: RF-STU-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para fotografía privada; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Foto permitida se visualiza solo por actor autorizado con URL breve.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-02-N

Requisito: RF-STU-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para fotografía privada; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Archivo malicioso, foto ajena o URL vencida no se entrega.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-03-P

Requisito: RF-STU-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** padrón sintético con estudiante consultable por sección y fecha y una jornada con padrón fijado.

**Acción y resultado esperado:** Confirmar una diferencia de sección del archivo con vigencia explícita. El estudiante es consultable en el grupo correcto por fecha y los padrones ya fijados conservan su historia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-03-N

Requisito: RF-STU-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** padrón sintético con asignación vigente y una jornada con padrón fijado.

**Acción y resultado esperado:** Intentar confirmar una asignación incompatible o reescribir un padrón fijado. Se rechaza la operación y se conservan las asistencias.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-04-P

Requisito: RF-STU-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview de importación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Previsualizar el padrón. El informe distingue altas, coincidencias, diferencias y rechazos, muestra totales por sección y conserva los datos persistidos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-04-N

Requisito: RF-STU-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview de importación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Rechazar fórmulas, macros, encabezados incompatibles y cruces de colegio. Reportar por fila los códigos repetidos y secciones desconocidas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-05-P

Requisito: RF-STU-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para commit de importación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Confirmar el padrón, reintentar la confirmación y subir el mismo archivo otra vez. Se guardan alumno y asignación juntos, el reintento recupera el informe y la recarga reconoce coincidencias.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-05-N

Requisito: RF-STU-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para commit de importación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Introducir un cambio concurrente desde preview y una fila rechazada. Se bloquea el conflicto, queda el rechazo en el informe y la omisión de un alumno conserva su estado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-06-P

Requisito: RF-STU-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** año de asistencia abierto con padrón, asistencias históricas y administrador autorizado.

**Acción y resultado esperado:** Cerrar el año con motivo y versión. Conservar padrón y asistencias consultables por actor autorizado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-STU-06-N

Requisito: RF-STU-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** año cerrado y versión obsoleta para un intento de cierre autorizado.

**Acción y resultado esperado:** Intentar modificar el padrón del año cerrado o cerrar con versión obsoleta. Rechazar ambas escrituras y preservar la historia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-FAM-01-P

Requisito: RF-FAM-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para vínculos verificados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Un apoderado consulta varios hijos y un alumno tiene varios vínculos válidos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-FAM-01-N

Requisito: RF-FAM-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para vínculos verificados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Saber nombre/DNI/código no crea vínculo ni acceso.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-FAM-02-P

Requisito: RF-FAM-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para contactos y recuperación familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Nuevo contacto se usa después de verificación.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-FAM-02-N

Requisito: RF-FAM-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para contactos y recuperación familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambiar contacto no modifica vínculo, rol ni permisos de otros usuarios.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-01-P

Requisito: RF-QR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para emisión y activación segura; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Solo se activa credencial cuyo PDF privado utilizable existe.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-01-N

Requisito: RF-QR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para emisión y activación segura; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Fallo al generar PDF no deja al alumno sin su anterior carnet válido por accidente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-02-P

Requisito: RF-QR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para carnets individuales y lotes; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Carnet legible se escanea en puerta y aula usando el mismo token.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-02-N

Requisito: RF-QR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para carnets individuales y lotes; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Descarga no autorizada o lote duplicado no expone ni emite credenciales adicionales.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-03-P

Requisito: RF-QR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para revocación y reposición; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reposición activa nueva versión y la anterior deja de validar.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-QR-03-N

Requisito: RF-QR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para revocación y reposición; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Token revocado entre preview y confirmación no produce registro.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-01-P

Requisito: RF-GAT-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para jornadas y padrón de puerta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Turnos mañana/tarde tienen controles propios.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-01-N

Requisito: RF-GAT-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para jornadas y padrón de puerta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Día no lectivo o matrícula de otro turno no genera ingreso ordinario.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-02-P

Requisito: RF-GAT-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para contexto de escaneo general; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Operador elige cámara y ve claramente puerta/turno.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-02-N

Requisito: RF-GAT-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para contexto de escaneo general; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Permiso de cámara denegado no produce registro ni activa modo anónimo.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-03-P

Requisito: RF-GAT-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview de ingreso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** QR válido muestra alumno correcto hasta confirmar/cancelar.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-03-N

Requisito: RF-GAT-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview de ingreso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** QR desconocido o segundo carnet no reemplaza la ficha pendiente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-04-P

Requisito: RF-GAT-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para confirmación de ingreso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Confirmación válida conserva hora observada y devuelve éxito tras commit.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-04-N

Requisito: RF-GAT-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para confirmación de ingreso; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Revocación, expiración exacta o turno incorrecto impide guardar.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-05-P

Requisito: RF-GAT-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para ingreso manual controlado; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Sin carnet registra método MANUAL y responsable.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-05-N

Requisito: RF-GAT-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para ingreso manual controlado; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Identidad dudosa sin autorización adicional no se confirma ordinariamente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-06-P

Requisito: RF-GAT-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cierre y calidad de puerta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Al cierre se identifica automáticamente la falta de ingreso de quienes no registraron; el job repetido cierra una vez y no crea ausencias de aula.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-06-N

Requisito: RF-GAT-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cierre y calidad de puerta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Caída general marca revisión y no genera conclusiones falsas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-07-P

Requisito: RF-GAT-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para ingreso excepcional y contingencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Ingreso aprobado conserva hora declarada y fecha de aprobación.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-GAT-07-N

Requisito: RF-GAT-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para ingreso excepcional y contingencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Personal de control no aprueba su solicitud ni altera aula.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-01-P

Requisito: RF-CLA-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para sesiones diarias esperadas; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Docente ve sus secciones pendientes/abiertas/finalizadas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-01-N

Requisito: RF-CLA-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para sesiones diarias esperadas; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Sesión no iniciada nunca aparece como lista de ausentes.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-02-P

Requisito: RF-CLA-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para inicio exclusivo de sesión; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Primer responsable autorizado obtiene sesión OPEN.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-02-N

Requisito: RF-CLA-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para inicio exclusivo de sesión; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Dos inicios concurrentes no crean sesiones ni dueños duplicados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-03-P

Requisito: RF-CLA-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview qr en aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Alumno sin ingreso de puerta obtiene preview de aula válido.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-03-N

Requisito: RF-CLA-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para preview qr en aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Alumno de otra sección y docente ajeno son rechazados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-04-P

Requisito: RF-CLA-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para presencia confirmada en aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Escaneo confirmado se recupera al recargar y no crea ingreso general.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-04-N

Requisito: RF-CLA-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para presencia confirmada en aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Doble clic o segunda lectura no suma otro día asistido.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-05-P

Requisito: RF-CLA-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para puntualidad por procedimiento; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** ROLL_CALL puede marcar puntual aunque la lectura sea posterior al horario.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-05-N

Requisito: RF-CLA-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para puntualidad por procedimiento; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Sin observación suficiente no asigna tarde ni puntual automáticamente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-06-P

Requisito: RF-CLA-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para registro manual de aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Se guarda método/actor y no se altera pertenencia del alumno.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-06-N

Requisito: RF-CLA-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para registro manual de aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Nombre libre fuera de padrón no crea alumno ni asistencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-07-P

Requisito: RF-CLA-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para rectificación antes de cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Alumno retirado vuelve a PENDING; evento original permanece.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-07-N

Requisito: RF-CLA-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para rectificación antes de cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** CLOSED o versión vieja rechaza la modificación ordinaria.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-08-P

Requisito: RF-CLA-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para resumen de cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Responsable revisa nombres de quienes quedarían ausentes.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-08-N

Requisito: RF-CLA-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para resumen de cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Preview QR pendiente o incidencia abierta bloquea preparación efectiva del cierre.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-09-P

Requisito: RF-CLA-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cierre atómico del aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Una confirmación revisada produce CLOSED y ausencias sin hora ficticia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-09-N

Requisito: RF-CLA-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cierre atómico del aula; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Resumen obsoleto o registro concurrente impide cierre basado en conteos viejos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-10-P

Requisito: RF-CLA-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para transferencia y toma de control; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambio de dueño invalida previews y conserva responsables previos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-10-N

Requisito: RF-CLA-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para transferencia y toma de control; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Dueño anterior no confirma con preview después de transferencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-11-P

Requisito: RF-CLA-11 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para recuperación de sesión incompleta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Tras pérdida de conexión se retoman registros comprometidos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-11-N

Requisito: RF-CLA-11 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para recuperación de sesión incompleta; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Job nocturno no marca ausencias por abandono o por no iniciar.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-12-P

Requisito: RF-CLA-12 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para reapertura administrativa; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Ausencias automáticas vuelven a pendientes; correcciones aprobadas se conservan.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-CLA-12-N

Requisito: RF-CLA-12 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para reapertura administrativa; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Docente/tutor ordinario no reabre ni borra evidencia del cierre.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-01-P

Requisito: RF-COR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para solicitudes posteriores al cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Docente presenta llegada posterior y apoderado justificación de su hijo.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-01-N

Requisito: RF-COR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para solicitudes posteriores al cierre; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Solicitud no altera asistencia antes de la decisión.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-02-P

Requisito: RF-COR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para decisión de corrección; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Aprobar llegada cambia estado vigente solo del contexto solicitado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-02-N

Requisito: RF-COR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para decisión de corrección; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Autoaprobación, sección ajena o intento del tutor de editar puerta se rechaza.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-03-P

Requisito: RF-COR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para justificaciones; fijar reloj si la regla depende del tiempo. Las exenciones individuales nuevas no forman parte del alcance objetivo (DEC-16).

**Acción y resultado esperado:** Ausencia justificada sigue en total de ausencias con desglose.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-03-N

Requisito: RF-COR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para justificaciones; fijar reloj si la regla depende del tiempo. Las exenciones individuales nuevas no forman parte del alcance objetivo (DEC-16).

**Acción y resultado esperado:** Justificar no transforma tarde en puntual ni ausencia en presencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-04-P

Requisito: RF-COR-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para enmienda de padrón; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Alta omitida se añade con historia de quién corrigió y por qué.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-COR-04-N

Requisito: RF-COR-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para enmienda de padrón; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reimportación no sustituye silenciosamente padrón/cierres ni duplica alumno en dos aulas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-01-P

Requisito: RF-SUP-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para panel general por contexto; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** ADMIN detecta pendientes y responsables reales.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-01-N

Requisito: RF-SUP-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para panel general por contexto; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Error de consulta no muestra cero ausentes como resultado válido.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-02-P

Requisito: RF-SUP-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para supervisión del tutor; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Tutor ve quién inició/cerró cada fecha sin editar puerta.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-02-N

Requisito: RF-SUP-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para supervisión del tutor; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Asignación revocada elimina acceso a secciones aunque sesión web siga abierta.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-03-P

Requisito: RF-SUP-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para detección de discrepancias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** ENTRY+ABSENT cerrado genera revisión sin acusar conducta.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-03-N

Requisito: RF-SUP-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para detección de discrepancias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Aula pendiente o calidad en revisión no produce falsa discrepancia definitiva.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-04-P

Requisito: RF-SUP-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para gestión de discrepancias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Resolución conserva motivo y cambios de fuente asociados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-04-N

Requisito: RF-SUP-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para gestión de discrepancias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cerrar caso no inventa una asistencia faltante ni modifica ambos controles.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-05-P

Requisito: RF-SUP-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para historial de responsables; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Se identifica dueño real y autor de cada cambio.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-SUP-05-N

Requisito: RF-SUP-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para historial de responsables; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambio de nombre/rol actual no elimina identidad histórica de responsables.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-01-P

Requisito: RF-POR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para portal familiar hoy; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Seleccionar un hijo muestra sus estados y contexto de cierre.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-01-N

Requisito: RF-POR-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para portal familiar hoy; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambiar ID no permite datos/fotos de otro estudiante.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-02-P

Requisito: RF-POR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para resumen familiar separado; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Desde matrícula hasta hoy los totales no duplican jornadas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-02-N

Requisito: RF-POR-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para resumen familiar separado; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Días futuros o no lectivos no inflan faltas; registros históricos de exención no se reclasifican sin decisión explícita.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-03-P

Requisito: RF-POR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para calendario familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Un día muestra ingreso y aula con su estado independiente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-03-N

Requisito: RF-POR-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para calendario familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No usa solo color ni convierte datos faltantes en ausencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-04-P

Requisito: RF-POR-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para historial y constancia familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambio de sección conserva información histórica correcta.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-POR-04-N

Requisito: RF-POR-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para historial y constancia familiar; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Vínculo revocado bloquea nueva descarga aunque export esté preparado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-01-P

Requisito: RF-REP-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cálculo de indicadores; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** P=8,A=2,Q=1,X=1 produce 80 % y cobertura 90.91 %.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-01-N

Requisito: RF-REP-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para cálculo de indicadores; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Denominador cero muestra N/A; justificada no se descuenta silenciosamente.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-02-P

Requisito: RF-REP-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para reportes autorizados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Tutor obtiene reporte solo de secciones vigentes autorizadas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-02-N

Requisito: RF-REP-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para reportes autorizados; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Filtro manipulado o sección ajena no expande alcance.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-03-P

Requisito: RF-REP-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para exportación csv; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** CSV conserva caracteres, datos y contexto seleccionado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-03-N

Requisito: RF-REP-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para exportación csv; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Celda con fórmula no se exporta como instrucción ejecutable.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-04-P

Requisito: RF-REP-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para exportación pdf; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** PDF legible declara filtros/fecha y funciona independientemente del CSV.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-REP-04-N

Requisito: RF-REP-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para exportación pdf; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Job/URL ajena no permite descargar datos privados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-01-P

Requisito: RF-OPS-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para auditoría de negocio y seguridad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cada corrección/revocación/exportación queda investigable.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-01-N

Requisito: RF-OPS-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para auditoría de negocio y seguridad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cuenta de app no edita/borrra auditoría ni registra QR/JWT/fotos crudos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-02-P

Requisito: RF-OPS-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para operaciones idempotentes inciertas; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Timeout después de commit recupera exactamente el recurso guardado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-02-N

Requisito: RF-OPS-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para operaciones idempotentes inciertas; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Misma clave con otro cuerpo devuelve conflicto sin segunda escritura.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-03-P

Requisito: RF-OPS-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para outbox y consumidores internos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Repetir consumidor actualiza una vez la proyección/incidencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-03-N

Requisito: RF-OPS-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para outbox y consumidores internos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Worker con lease vencido no confirma encima de nuevo propietario.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-04-P

Requisito: RF-OPS-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para separación de notificaciones futuras; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Guardado/historial funciona sin proveedor push/WhatsApp/SMS.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-04-N

Requisito: RF-OPS-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para separación de notificaciones futuras; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Prueba de fase1 no hace llamadas de envío de asistencia, incluso al cerrar aula.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-05-P

Requisito: RF-OPS-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para panel y control de jobs; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reanudar importación/exportación/cierre no duplica efecto.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-05-N

Requisito: RF-OPS-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para panel y control de jobs; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Usuario no administrativo no invoca scheduler interno.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-06-P

Requisito: RF-OPS-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para privacidad y retención; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Simulación informa filas/objetos afectados sin borrarlos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-06-N

Requisito: RF-OPS-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para privacidad y retención; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Apoderado no ejecuta purga directa ni elimina datos ajenos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-07-P

Requisito: RF-OPS-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para respaldo completo; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Manifest y checksum cubren fotos, carnets y relaciones.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-07-N

Requisito: RF-OPS-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para respaldo completo; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Dump SQL sin objetos no se declara copia completa.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-08-P

Requisito: RF-OPS-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para restauración y reconciliación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Ensayo recupera ambos controles, vínculos y artefactos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-08-N

Requisito: RF-OPS-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para restauración y reconciliación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Replay tras restore no despacha historial de asistencia ni invitaciones antiguas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-09-P

Requisito: RF-OPS-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para monitoreo y contingencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Incidente distingue puerta/aula y mantiene resultados desconocidos visibles.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-09-N

Requisito: RF-OPS-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para monitoreo y contingencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Caída técnica no produce éxito local ni faltas automáticas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-10-P

Requisito: RF-OPS-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para despliegue reproducible; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Desde repositorio limpio se prepara entorno sintético documentado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-10-N

Requisito: RF-OPS-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para despliegue reproducible; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No desplegar migración destructiva sin respaldo/reconciliación ni habilitar gastos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-11-P

Requisito: RF-OPS-11 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para manuales, capacitación y transferencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Operadores/tutores/familias completan recorridos del piloto.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-OPS-11-N

Requisito: RF-OPS-11 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para manuales, capacitación y transferencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No declarar entrega si faltan responsable de soporte y recuperación probada.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-01-P

Requisito: RNF-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para integridad y concurrencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Carreras de inicio/confirmación/cierre respetan invariantes.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-01-N

Requisito: RNF-01 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para integridad y concurrencia; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No certificar con mocks una transacción real ni aceptar cierre parcial.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-02-P

Requisito: RNF-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para seguridad por objeto; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Recurso propio autorizado y ajeno denegado bajo mismo endpoint.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-02-N

Requisito: RNF-02 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para seguridad por objeto; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Service role/secretos no llegan al navegador ni habilitan rutas directas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-03-P

Requisito: RNF-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para rendimiento y capacidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Reporte presenta p95/p99, errores, pool, dispositivo y condiciones.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-03-N

Requisito: RNF-03 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para rendimiento y capacidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No confundir cinco lectores de puerta con toda la concurrencia del colegio.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-04-P

Requisito: RNF-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para accesibilidad y compatibilidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Recorridos críticos funcionan sin depender solo de color o sonido.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-04-N

Requisito: RNF-04 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para accesibilidad y compatibilidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** API experimental ausente o cámara denegada presenta recuperación usable.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-05-P

Requisito: RNF-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para recuperación operativa; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Restauración y caída de red tienen evidencia reproducible.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-05-N

Requisito: RNF-05 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para recuperación operativa; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No confundir copia disponible con recuperación ensayada.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-06-P

Requisito: RNF-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para privacidad y minimización; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Logs, prompts, capturas y eventos no contienen menores reales ni secretos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-06-N

Requisito: RNF-06 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para privacidad y minimización; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Token QR/fotos públicas o reportes ajenos impiden aceptar entrega.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-07-P

Requisito: RNF-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para mantenibilidad y contratos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Cambio de regla identifica tareas, consumidores y pruebas afectados.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-07-N

Requisito: RNF-07 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para mantenibilidad y contratos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No crear reglas distintas en UI/API ni editar producción sin historial.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-08-P

Requisito: RNF-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para observabilidad verificable; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Operación fallida localizable por correlationId y eventos mínimos.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-08-N

Requisito: RNF-08 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para observabilidad verificable; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No exponer nombres/tokens en dashboard técnico o alertas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-09-P

Requisito: RNF-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para costo y sostenibilidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Presupuesto y capacidad reales se revisan antes de lanzamiento.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-09-N

Requisito: RNF-09 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para costo y sostenibilidad; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Plan gratuito no se declara ilimitado ni SLA contratado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-10-P

Requisito: RNF-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para diseño aprobado con stitch; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Evidencia conecta brief, resultado, aprobación y pantalla implementada.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-RNF-10-N

Requisito: RNF-10 · Fase 1 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para diseño aprobado con stitch; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Referencia o aprobación ausente no habilita una pantalla; el silencio no es aprobación.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-01-P

Requisito: RF-F2-01 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para selección de canal y adopción; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Piloto de canal define cobertura, límites y responsables.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-01-N

Requisito: RF-F2-01 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para selección de canal y adopción; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No asumir un canal universal ni activar facturación sin autorización.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-02-P

Requisito: RF-F2-02 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para suscripción y preferencias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Revocar vínculo/canal cancela envíos pendientes futuros.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-02-N

Requisito: RF-F2-02 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para suscripción y preferencias; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Código de alumno no permite suscribirse a notificaciones ajenas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-03-P

Requisito: RF-F2-03 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para despacho de avisos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Aviso de ingreso incluye tardanza; ausencia exige cierre válido y política revisada.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-03-N

Requisito: RF-F2-03 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para despacho de avisos; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Activar canal no envía historia anterior ni ausencias ya corregidas.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-04-P

Requisito: RF-F2-04 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para estados de entrega y cambios; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Aceptado/entregado/consultado se distinguen cuando existe evidencia.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-04-N

Requisito: RF-F2-04 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para estados de entrega y cambios; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Webhook falso/repetido no inventa recepción ni retrocede estado.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-05-P

Requisito: RF-F2-05 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para piloto de comunicación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** Familias reciben prueba consentida y entienden qué significa el aviso.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-F2-05-N

Requisito: RF-F2-05 · Fase 2 · Estado: NO EJECUTADO.

**Preparación:** fixtures sintéticos y permisos/estado necesarios para piloto de comunicación; fijar reloj si la regla depende del tiempo.

**Acción y resultado esperado:** No prometer presencia continua ni entrega instantánea universal.

**Evidencia requerida:** datos/estado inicial, petición o acción, respuesta y estado persistido; comando/entorno/commit. Usar PostgreSQL real cuando participen constraints o transacciones.

## TC-X-01 — Independencia sin puerta

**Resultado verificable:** Confirmar aula de un alumno sin entrada; solo aparece PRESENT de aula.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-02 — Independencia sin aula

**Resultado verificable:** Confirmar puerta; sesión aula PLANNED y resultado PENDING permanecen sin cambios.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-03 — Dos turnos en el mismo salón

**Resultado verificable:** Primaria mañana y secundaria tarde comparten salón físico; no se mezclan padrones ni sesiones.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-04 — Inicio concurrente

**Resultado verificable:** Dos docentes autorizados inician la misma sección/día; un dueño y una sesión.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-05 — Confirmación vs cierre

**Resultado verificable:** Sincronizar dos transacciones; resultado coherente y resumen obsoleto rechazado cuando corresponde.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-06 — Transferencia vs confirmación

**Resultado verificable:** Aceptar transferencia con preview abierto; dueño anterior recibe OWNER_CHANGED y no escribe.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-07 — Revocación vs confirmación

**Resultado verificable:** Revocar carnet antes del commit de confirmación; rechazar ambos contextos sin efectos parciales.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-08 — Caída después del commit

**Resultado verificable:** Cortar respuesta después de guardar; recuperar por operationKey, sin duplicado ni nueva notificación.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-09 — Caída antes del commit

**Resultado verificable:** Inducir fallo tras cambios parciales de la transacción; rollback sin asistencia huérfana.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-10 — Resumen de cierre vencido

**Resultado verificable:** Caducar closePreview y confirmar; no cerrar ni crear ausencias.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-11 — Reloj manipulado

**Resultado verificable:** Alterar hora y zona de teléfono; fecha/horario se calculan en servidor.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-12 — Lista tardía con alumnos puntuales

**Resultado verificable:** ROLL_CALL después del umbral no marca a todos tarde automáticamente.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-13 — Puntualidad desconocida

**Resultado verificable:** Presencia UNDETERMINED se excluye del denominador de puntualidad, no del de asistencia.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-14 — Sesión abandonada

**Resultado verificable:** Dejar OPEN hasta día siguiente; seguir pendiente, sin faltas automáticas.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-15 — Sección nunca iniciada

**Resultado verificable:** PLANNED al terminar jornada; panel pendiente, sin ausencias.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-16 — Llegada posterior

**Resultado verificable:** Aprobar CLASS tras cierre; no modifica GATE y conserva evento de ausencia previo.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-17 — Tutor es registrador

**Resultado verificable:** Solicitante y tutor mismo usuario; no autoaprueba, ADMIN resuelve.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-18 — Tutor intenta puerta

**Resultado verificable:** Puede leer ingresos de su grupo, pero corregirlos devuelve 403.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-19 — Reapertura con correcciones

**Resultado verificable:** Reabrir: ausencias automáticas a PENDING, correcciones individuales conservadas, ciclo anterior visible.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-20 — Cambio de sección histórico

**Resultado verificable:** Traslado futuro no mueve resultados previos ni crea segunda asistencia del día.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-21 — Suspensión después del registro

**Resultado verificable:** Conservar eventos y excluir obligación según reconciliación de calendario con motivo.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-22 — Hermanos y apoderados

**Resultado verificable:** Un apoderado ve dos hijos; otro solo uno; totals/calendario no cruzan alumnos.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-23 — Revocación durante exportación

**Resultado verificable:** Revocar vínculo tras preparar PDF; descarga nueva rechazada.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-24 — Docente reemplazante vencido

**Resultado verificable:** Grant temporal vencido bloquea lectura/confirmación aun con sesión web abierta.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-25 — Importación cambió desde preview

**Resultado verificable:** Modificar matrícula antes del commit; fila conflictiva visible, no sobrescritura.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-26 — Canal externo ausente

**Resultado verificable:** Ejecutar todos los flujos fase1 con adaptadores de notificación de asistencia no instalados.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-27 — No replay al activar fase2

**Resultado verificable:** Habilitar desde fecha acordada; eventos anteriores no se envían.

**Fase:** 2 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-28 — Informe sin datos

**Resultado verificable:** Período vacío muestra N/A/leyenda y no confunde error de DB con cero.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-29 — Resultado métrico normativo

**Resultado verificable:** P=8,A=2,Q=1,X=1: 80 % asistencia y 90.91 % cobertura, una justificada sigue dentro de A.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-30 — DB privada

**Resultado verificable:** Probar acceso de anon/authenticated directo, rol app y rol migración; solo vías autorizadas funcionan.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-31 — Carnet artefacto fallido

**Resultado verificable:** Generación PDF falla; credencial anterior permanece salvo revocación urgente explícita.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-32 — Restauración completa

**Resultado verificable:** Restaurar base/objetos; validar fotos, QR, sesiones, vínculos; ningún envío externo histórico.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-33 — Lease vencido

**Resultado verificable:** Worker antiguo despierta después de nuevo claim; fencing impide confirmar su trabajo obsoleto.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-34 — Accesibilidad de cierre

**Resultado verificable:** Revisar lista futura de ausentes con teclado/lector de pantalla y recuperar conflicto sin perder foco.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-35 — Identidad sin foto

**Resultado verificable:** Flujo ordinario no confirma identidad dudosa; excepción documentada por ADMIN.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.

## TC-X-36 — Cuota e infraestructura

**Resultado verificable:** Simular dependencia no disponible; integridad preservada y limitación visible, sin cargos automáticos.

**Fase:** 1 · **Estado:** NO EJECUTADO. Preparar condiciones controladas y comprobar ambos contextos y eventos; evidencia en tarea de integración/release correspondiente.
