# 16. Catálogo de superficies y evidencia de diseño

El catálogo describe cobertura; el estado vigente y la aprobación de cada revisión se consultan en [control de implementación](../control/estado_implementacion.md) y [aprobaciones visuales](../control/aprobaciones_stitch.md). ST-00 tiene una propuesta local en REVIEW; esto no acredita integración ni aprobación del resto de superficies. El índice de tareas incluye diseño y posterior integración por separado.

| ID | Superficie | Requisitos | Brief |
|---|---|---|---|
| ST-00 | Sistema visual y navegación | RNF-04, RNF-10 | [Brief](../prompts/stitch/ST-00.md) |
| ST-01 | Inicio de sesión | RF-IAM-01, RNF-02 | [Brief](../prompts/stitch/ST-01.md) |
| ST-02 | Invitación recuperación y MFA | RF-IAM-02, RF-IAM-04 | [Brief](../prompts/stitch/ST-02.md) |
| ST-03 | Estructura escolar y configuración | RF-SCH-01, RF-SCH-02 | [Brief](../prompts/stitch/ST-03.md) |
| ST-04 | Horarios y calendario | RF-SCH-03, RF-SCH-04 | [Brief](../prompts/stitch/ST-04.md) |
| ST-05 | Estudiantes y fotografía | RF-STU-01, RF-STU-02 | [Brief](../prompts/stitch/ST-05.md) |
| ST-06 | Matrícula historial y promoción | RF-STU-03, RF-STU-06 | [Brief](../prompts/stitch/ST-06.md) |
| ST-07 | Importación y revisión por fila | RF-STU-04, RF-STU-05 | [Brief](../prompts/stitch/ST-07.md) |
| ST-08 | Usuarios roles y ámbitos | RF-IAM-03 | [Brief](../prompts/stitch/ST-08.md) |
| ST-09 | Docentes tutores y reemplazos | RF-SCH-05 | [Brief](../prompts/stitch/ST-09.md) |
| ST-10 | Apoderados y vínculos | RF-FAM-01, RF-FAM-02 | [Brief](../prompts/stitch/ST-10.md) |
| ST-11 | Carnets y credenciales | RF-QR-01, RF-QR-02, RF-QR-03 | [Brief](../prompts/stitch/ST-11.md) |
| ST-12 | Puerta contexto y cámara | RF-GAT-01, RF-GAT-02 | [Brief](../prompts/stitch/ST-12.md) |
| ST-13 | Puerta ficha y confirmación | RF-GAT-03, RF-GAT-04, RF-GAT-05 | [Brief](../prompts/stitch/ST-13.md) |
| ST-14 | Puerta consulta y excepciones | RF-GAT-06, RF-GAT-07 | [Brief](../prompts/stitch/ST-14.md) |
| ST-15 | Selección de sección y sesión diaria | RF-CLA-01, RF-CLA-02 | [Brief](../prompts/stitch/ST-15.md) |
| ST-16 | Aula escaneo y presencia | RF-CLA-03, RF-CLA-04, RF-CLA-05 | [Brief](../prompts/stitch/ST-16.md) |
| ST-17 | Aula registro manual y rectificación abierta | RF-CLA-06, RF-CLA-07 | [Brief](../prompts/stitch/ST-17.md) |
| ST-18 | Revisión y cierre del aula | RF-CLA-08, RF-CLA-09 | [Brief](../prompts/stitch/ST-18.md) |
| ST-19 | Sesión finalizada e historial | RF-CLA-09, RF-CLA-11, RF-SUP-05 | [Brief](../prompts/stitch/ST-19.md) |
| ST-20 | Transferencia de responsable | RF-CLA-10 | [Brief](../prompts/stitch/ST-20.md) |
| ST-21 | Solicitudes y decisiones | RF-COR-01, RF-COR-02, RF-COR-03 | [Brief](../prompts/stitch/ST-21.md) |
| ST-22 | Reapertura y enmienda de padrón | RF-CLA-12, RF-COR-04 | [Brief](../prompts/stitch/ST-22.md) |
| ST-23 | Panel administrativo diario | RF-SUP-01, RF-OPS-09 | [Brief](../prompts/stitch/ST-23.md) |
| ST-24 | Panel del tutor y discrepancias | RF-SUP-02, RF-SUP-03, RF-SUP-04 | [Brief](../prompts/stitch/ST-24.md) |
| ST-25 | Reportes e indicadores | RF-REP-01, RF-REP-02, RF-REP-03, RF-REP-04 | [Brief](../prompts/stitch/ST-25.md) |
| ST-26 | Familia estudiantes y hoy | RF-POR-01 | [Brief](../prompts/stitch/ST-26.md) |
| ST-27 | Familia resumen y calendario | RF-POR-02, RF-POR-03 | [Brief](../prompts/stitch/ST-27.md) |
| ST-28 | Familia historial y justificación | RF-POR-04, RF-COR-01 | [Brief](../prompts/stitch/ST-28.md) |
| ST-29 | Perfil y contactos familiares | RF-FAM-02 | [Brief](../prompts/stitch/ST-29.md) |
| ST-30 | Auditoría e historial administrativo | RF-OPS-01 | [Brief](../prompts/stitch/ST-30.md) |
| ST-31 | Operación jobs y recuperación | RF-OPS-05, RF-OPS-07, RF-OPS-08, RF-OPS-09 | [Brief](../prompts/stitch/ST-31.md) |
| ST-32 | Plantillas de carnet y reportes | RF-QR-02, RF-REP-04, RNF-10 | [Brief](../prompts/stitch/ST-32.md) |
| ST-33 | Estados transversales y ayuda | RNF-04, RF-OPS-11 | [Brief](../prompts/stitch/ST-33.md) |
| ST-34 | Privacidad y conservación | RF-OPS-06 | [Brief](../prompts/stitch/ST-34.md) |

## ST-00 — Sistema visual y navegación

**Revisión actual:** [Propuesta local 01](../design/ST-00/revision-01.md), pendiente de aprobación explícita; sin inspección visual automática.

Establecer identidad institucional y distinguir contextos de trabajo.

**Elementos:** Roles activos; turno; fecha; navegación; botones; tablas; tipografía; tokens de color y espacio.

**Recorrido:** Seleccionar contexto; navegar sin perder la sección activa; conservar jerarquía de acciones.

**Estados específicos:** Cambio de rol; móvil estrecho; teclado; sesión expirada; sin permisos.

**Tareas:** T-UX-00-D y T-UX-00-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-01 — Inicio de sesión

**Revisión actual:** [Revisión 06 aprobada](../design/ST-01/revision-06.md) para integrar; el funcionamiento real se valida por separado en T-UX-01-I. La primera pantalla de acceso tras la landing sigue siendo ST-01.

Acceso individual seguro con mensajes claros.

**Elementos:** Correo; contraseña; mostrar contraseña; recuperación; mensaje de error genérico.

**Recorrido:** Ingresar; validar; dirigir según permisos; cerrar sesión.

**Estados específicos:** Credencial inválida; bloqueo temporal; cuenta desactivada; red caída; carga.

**Tareas:** T-UX-01-D y T-UX-01-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-02 — Invitación recuperación y MFA

Completar acceso verificado y proteger cuentas privilegiadas.

**Elementos:** Invitación; vigencia; nueva contraseña; código MFA; método de recuperación institucional.

**Recorrido:** Aceptar invitación; configurar/validar MFA; recuperar cuenta mediante canal verificado.

**Estados específicos:** Token vencido/usado; código inválido; correo no recibido; respuesta genérica; recuperación asistida.

**Tareas:** T-UX-02-D y T-UX-02-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-03 — Estructura escolar y configuración

Configurar grupos y aulas físicas sin confundirlos.

**Elementos:** Año; nivel; grado; sección; turno; salón; fechas de uso; punto de ingreso.

**Recorrido:** Crear catálogos; asignar salón; revisar conflictos; desactivar sin borrar historia.

**Estados específicos:** Grupo duplicado; salón ocupado en mismo turno; año cerrado; datos usados; vacío.

**Tareas:** T-UX-03-D y T-UX-03-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-04 — Horarios y calendario

Configurar fechas de clase y horarios de ingreso por turno.

**Elementos:** Calendario; días con y sin clases; turnos; apertura, tardanza y cierre de ingreso. No se configuran horas ni puntualidad para aula; ST-04 no gestiona exenciones individuales.

**Recorrido:** Configurar una fecha actual o futura o un horario de ingreso; previsualizar el impacto; confirmar; consultar historia.

**Estados específicos:** Horario inválido; fecha pasada de solo consulta; impacto que requiere revisión; conflicto de versión; permisos o servicio no disponibles.

**Tareas:** T-UX-04-D y T-UX-04-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-05 — Estudiantes y fotografía

Administrar identidad institucional con fotografía privada.

**Elementos:** Código; nombres; apellidos; estado; documento opcional; foto; validaciones de carga.

**Recorrido:** Buscar; crear; editar; cargar foto; desactivar con motivo.

**Estados específicos:** Sin foto; código duplicado; archivo rechazado; nombre largo; edición concurrente.

**Tareas:** T-UX-05-D y T-UX-05-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-06 — Matrícula historial y promoción

Gestionar pertenencia al grupo y conservar historia anual.

**Elementos:** Estudiante; sección; turno; fechas; historial; año destino; preview de promoción.

**Recorrido:** Matricular; programar traslado; simular promoción; revisar; confirmar.

**Estados específicos:** Solapamiento; jornada ya abierta; alumno sin destino; año cerrado; cambios masivos.

**Tareas:** T-UX-06-D y T-UX-06-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-07 — Importación y revisión por fila

Cargar datos con diagnóstico y confirmación explícita.

**Elementos:** Tipo; archivo; mapeo; filas válidas; cambios; rechazadas; selección de commit; resultado.

**Recorrido:** Cargar; mapear; validar; revisar; confirmar parcial explícito o completo; descargar informe.

**Estados específicos:** Archivo peligroso; contactos repetidos; fila cambiada desde preview; reintento; trabajo detenido.

**Tareas:** T-UX-07-D y T-UX-07-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-08 — Usuarios roles y ámbitos

Asignar capacidades con límites visibles.

**Elementos:** Cuenta; roles; permiso; puerta/turno/sección; vigencias; motivo; MFA.

**Recorrido:** Invitar; asignar; revisar acceso efectivo; revocar.

**Estados específicos:** Grant vencido; cuenta inactiva; rol incompatible; cambio concurrente; revocación confirmada.

**Tareas:** T-UX-08-D y T-UX-08-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-09 — Docentes tutores y reemplazos

Designar responsables previstos y suplencias.

**Elementos:** Sección; tutor; primer docente por día; reemplazo; fechas; permisos derivados.

**Recorrido:** Asignar; comprobar cobertura; programar suplencia; revocar.

**Estados específicos:** Dos tutores titulares solapados; sustituto sin permiso; día sin responsable; vigencia terminada.

**Tareas:** T-UX-09-D y T-UX-09-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-10 — Apoderados y vínculos

Verificar a quién se permite consultar a cada menor.

**Elementos:** Contacto; cuenta; relación; estudiantes; verificado por; fechas; alcance histórico.

**Recorrido:** Crear contacto; verificar vínculo; invitar; revocar.

**Estados específicos:** Contacto sin cuenta; vínculo pendiente; hermanos; dos apoderados; intento de autovinculación.

**Tareas:** T-UX-10-D y T-UX-10-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-11 — Carnets y credenciales

Emitir y reponer identificaciones recuperables.

**Elementos:** Estudiante; estado credencial; versión; PDF; lote; diseño aprobado; motivo de revocación.

**Recorrido:** Previsualizar; emitir; esperar artefacto; descargar; reimprimir o reponer.

**Estados específicos:** PDF fallido; credencial PENDING; carnet revocado; lote parcial; sin foto.

**Tareas:** T-UX-11-D y T-UX-11-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-12 — Puerta contexto y cámara

Seleccionar punto/turno y preparar escaneo general.

**Elementos:** Punto; turno; jornada; estado de red; selector de cámara; permiso; ayuda de enfoque.

**Recorrido:** Abrir contexto autorizado; activar cámara; mostrar listo.

**Estados específicos:** Sin cámara; permiso denegado; turno equivocado; jornada cerrada/no lectiva; sesión expirada.

**Tareas:** T-UX-12-D y T-UX-12-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-13 — Puerta ficha y confirmación

Verificar identidad y confirmar llegada sin sustitución accidental.

**Elementos:** Foto; nombre; código; sección; hora observada; puntualidad; contador; confirmar; cancelar; búsqueda manual.

**Recorrido:** Detectar; congelar ficha; verificar; confirmar; mostrar resultado; liberar lector.

**Estados específicos:** QR ajeno/revocado; preview vencido; duplicado; timeout desconocido; identidad dudosa.

**Tareas:** T-UX-13-D y T-UX-13-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-14 — Puerta consulta y excepciones

Revisar ingresos y tramitar situaciones fuera del registro ordinario.

**Elementos:** Entradas; sin ingreso; exentos; calidad de jornada; solicitudes; hora declarada; motivos.

**Recorrido:** Consultar; filtrar; solicitar excepción/contingencia; ADMIN decide.

**Estados específicos:** Cierre con previews previos; incidencia de red; solicitud rechazada; registro ya existente.

**Tareas:** T-UX-14-D y T-UX-14-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-15 — Selección de sección y sesión diaria

Iniciar el control correcto con un responsable identificado.

**Elementos:** Nivel; turno; grado/sección; salón informativo; fecha; responsable previsto/real; estados.

**Recorrido:** Filtrar pendientes; elegir sección; revisar padrón; iniciar.

**Estados específicos:** Sesión ya abierta por otro; sección finalizada; sin padrón; día no lectivo; autorización vencida.

**Tareas:** T-UX-15-D y T-UX-15-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-16 — Aula escaneo y presencia

Registrar presencia una vez al día con contexto estable.

**Elementos:** Sección; dueño; modo; foto; código; alumno; puntualidad; observación; confirmación; contadores.

**Recorrido:** Escanear; verificar; declarar puntualidad si procede; confirmar; continuar.

**Estados específicos:** Alumno de otra sección; sin ingreso de puerta permitido; duplicado; dueño cambiado; cierre concurrente.

**Tareas:** T-UX-16-D y T-UX-16-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-17 — Aula registro manual y rectificación abierta

Resolver carnet ausente u omisión antes de cerrar sin perder trazabilidad.

**Elementos:** Padrón acotado; foto; motivo; puntualidad; registro actual; versión.

**Recorrido:** Buscar; verificar; confirmar manual; invalidar un registro equivocado con motivo.

**Estados específicos:** Identidad dudosa; alumno fuera del padrón; sesión CLOSED; edición obsoleta; ya registrado.

**Tareas:** T-UX-17-D y T-UX-17-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-18 — Revisión y cierre del aula

Hacer explícito quién quedará ausente antes de finalizar.

**Elementos:** Presentes; pendientes; exentos; lista nominal de futuros ausentes; alertas; responsable; versión del resumen.

**Recorrido:** Preparar resumen; revisar pendientes; volver a registrar o confirmar cierre.

**Estados específicos:** Preview QR pendiente; resumen obsoleto; incidencia abierta; timeout; cierre ya realizado.

**Tareas:** T-UX-18-D y T-UX-18-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-19 — Sesión finalizada e historial

Consultar cierre y responsables sin habilitar escaneo ordinario.

**Elementos:** Estado; fechas; apertura; cierre; responsables; alumnos; métodos; ciclos; historial.

**Recorrido:** Ver resultados; consultar cambios; iniciar solicitud posterior autorizada.

**Estados específicos:** Sesión incompleta histórica; reapertura señalada; datos en revisión; acceso revocado.

**Tareas:** T-UX-19-D y T-UX-19-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-20 — Transferencia de responsable

Entregar el control de sesión sin dos propietarios concurrentes.

**Elementos:** Responsable actual; receptor elegible; motivo; vigencia; aceptación; toma administrativa.

**Recorrido:** Proponer receptor; esperar aceptación; aceptar; refrescar propiedad.

**Estados específicos:** Receptor sin permiso; transferencia cancelada; preview invalidado; dueño anterior bloqueado.

**Tareas:** T-UX-20-D y T-UX-20-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-21 — Solicitudes y decisiones

Revisar llegadas posteriores y justificaciones con contexto y evidencia.

**Elementos:** Tipo; estudiante; puerta/aula; antes/después; motivo; sustento; solicitante; decisión.

**Recorrido:** Presentar; revisar permisos y versión; aprobar/rechazar; mostrar efecto.

**Estados específicos:** Autoaprobación bloqueada; tutor intenta puerta; evidencia vencida; solicitud ya decidida.

**Tareas:** T-UX-21-D y T-UX-21-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-22 — Reapertura y enmienda de padrón

Reservar a ADMIN cambios excepcionales con impacto explícito.

**Elementos:** Sesión/ciclo; ausencias que vuelven a pendiente; correcciones preservadas; altas/bajas; motivo.

**Recorrido:** Simular impacto; revisar; confirmar versión; asignar responsable.

**Estados específicos:** Datos cambiaron; alumno con resultado en otra sección; operación repetida; falta de permiso.

**Tareas:** T-UX-22-D y T-UX-22-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-23 — Panel administrativo diario

Supervisar ambos turnos y distinguir pendientes de fallos.

**Elementos:** Fecha; nivel; turno; secciones; estados; responsables; avances; incidencias; salud resumida.

**Recorrido:** Filtrar; priorizar pendientes; abrir sesión/caso; asignar responsable.

**Estados específicos:** Aula sin iniciar; sesión abierta al día siguiente; red caída; consulta fallida; cero real.

**Tareas:** T-UX-23-D y T-UX-23-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-24 — Panel del tutor y discrepancias

Supervisar el grupo y revisar diferencias entre controles.

**Elementos:** Sección asignada; puerta y aula separadas; casos; responsables; solicitudes; historial.

**Recorrido:** Elegir fecha; revisar diferencia; investigar; vincular corrección; resolver.

**Estados específicos:** Asignación vencida; registro fuente corregido; aula pendiente; tutor sin permiso de edición de puerta.

**Tareas:** T-UX-24-D y T-UX-24-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-25 — Reportes e indicadores

Mostrar resultados comprensibles y exportar con ámbito controlado.

**Elementos:** Período; contexto; sección; presentes/ingresos; ausentes/sin ingreso; pendientes; cobertura; N/A; exportar.

**Recorrido:** Filtrar; consultar; ver metodología; exportar CSV/PDF; descargar privado.

**Estados específicos:** Denominador cero; revisión; exportación fallida; formato independiente; permiso revocado.

**Tareas:** T-UX-25-D y T-UX-25-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-26 — Familia estudiantes y hoy

Ofrecer una lectura clara del día para cada hijo.

**Elementos:** Selector de estudiante; fecha; ingreso; aula; hora; cierre; actualización; acceso a historial.

**Recorrido:** Seleccionar hijo; consultar dos controles; actualizar.

**Estados específicos:** Sin hijos vinculados; matrícula futura; no lectivo; aula pendiente; ingreso faltante con presencia de aula.

**Tareas:** T-UX-26-D y T-UX-26-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-27 — Familia resumen y calendario

Explorar el período sin mezclar controles ni ocultar pendientes.

**Elementos:** Año/mes/rango; dos bloques de totales; cobertura; calendario doble; leyenda textual.

**Recorrido:** Filtrar; leer resumen; elegir fecha; abrir detalle.

**Estados específicos:** Futuro; exención; falta justificada; tardanza indeterminada; solo teclado; falla de carga.

**Tareas:** T-UX-27-D y T-UX-27-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-28 — Familia historial y justificación

Consultar días concretos y presentar una petición sin editar datos.

**Elementos:** Fecha; sección histórica; puerta; aula; puntualidad; estado de justificación; sustento; constancia.

**Recorrido:** Filtrar; ver detalle; presentar petición; seguir estado; descargar constancia propia.

**Estados específicos:** Vínculo revocado; solicitud pendiente/rechazada; archivo rechazado; información corregida.

**Tareas:** T-UX-28-D y T-UX-28-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-29 — Perfil y contactos familiares

Mantener acceso y contacto propios verificados.

**Elementos:** Datos de cuenta; contacto; verificación pendiente; recuperación; sesiones.

**Recorrido:** Solicitar cambio; verificar; confirmar; consultar ayuda institucional.

**Estados específicos:** Token vencido; intento de cambiar vínculos/roles; contacto no verificado; sin correo usable.

**Tareas:** T-UX-29-D y T-UX-29-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-30 — Auditoría e historial administrativo

Investigar quién cambió qué con acceso mínimo.

**Elementos:** Actor; acción; objeto; fecha; motivo; correlación; antes/después saneado.

**Recorrido:** Filtrar; abrir evento; relacionar solicitud y cambio.

**Estados específicos:** Sin resultados; acceso denegado; PII restringida; evento no editable.

**Tareas:** T-UX-30-D y T-UX-30-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-31 — Operación jobs y recuperación

Ver salud, trabajos y capacidad sin confundir infraestructura con asistencia.

**Elementos:** Jobs; intentos; errores saneados; último backup; última restauración; cuotas; incidentes; reintento.

**Recorrido:** Detectar; abrir diagnóstico; seguir runbook; reintentar autorizado; verificar.

**Estados específicos:** Lease expirado; error de proveedor; cuota; backup incompleto; tarea pendiente.

**Tareas:** T-UX-31-D y T-UX-31-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-32 — Plantillas de carnet y reportes

Producir artefactos impresos legibles y consistentes.

**Elementos:** Carnet: nombre/foto/código/QR; reporte: filtros/fecha/paginación/leyenda.

**Recorrido:** Previsualizar; aprobar; generar; comprobar impresión y lectura.

**Estados específicos:** Nombre largo; foto ausente; múltiples páginas; QR con margen insuficiente; cero registros.

**Tareas:** T-UX-32-D y T-UX-32-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-33 — Estados transversales y ayuda

Mantener recuperación comprensible ante fallos y tareas frecuentes.

**Elementos:** Sin conexión; resultado desconocido; permiso denegado; sesión vencida; ayuda por rol.

**Recorrido:** Identificar situación; mostrar acción permitida; recuperar estado de servidor.

**Estados específicos:** Sin éxito local; datos privados ocultos; enlaces de ayuda; foco y anuncios accesibles.

**Tareas:** T-UX-33-D y T-UX-33-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.

## ST-34 — Privacidad y conservación

Revisar solicitudes y políticas con ejecución controlada.

**Elementos:** Categoría; política aprobada; plazo; fundamento; solicitud; simulación; afectados; ejecución.

**Recorrido:** Recibir solicitud; verificar; decidir; simular; ejecutar autorizado.

**Estados específicos:** Retención por controversia; política sin aprobación; solicitud ajena; resultado cambió desde simulación.

**Tareas:** T-UX-34-D y T-UX-34-I. Datos ficticios; reglas de los documentos funcionales prevalecen sobre ejemplos visuales.
