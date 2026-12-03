# 06. Asistencia diaria en aula

## 1. Unidad de control

Una sesión por `(school_id, section_id, school_day)`. La sección pertenece a un año/nivel/turno. No usar aula física ni curso como clave. Cada alumno tiene un único resultado de aula por colegio/fecha, vinculado a la sesión de su matrícula. La sesión es independiente del registro de puerta. Aula tiene una ventana propia de inicio y fin por turno, independiente de Puerta.

Una lista nueva exige un horario de Aula efectivo para esa fecha y turno. Sin horario, se muestra «Horario sin configurar» y se rechaza el inicio con `AULA_WINDOW_NOT_CONFIGURED`. Antes de la apertura y desde el corte no se permite iniciar. Cada sesión abierta conserva el corte que fijó al comenzar, aunque se publique una configuración posterior. Las listas sin cerrar conservan sus registros y los pendientes no se convierten en faltas.

La vista operativa «Hoy» del docente muestra únicamente las secciones cuyo turno está dentro del horario y calendario configurados. Las secciones futuras o vencidas no se mezclan con las activas; sus registros se conservan. Las listas propias ya iniciadas respetan su corte fijado. La próxima apertura y el siguiente cambio se calculan en el servidor para actualizar la pantalla incluso cuando no hay listas visibles. El monitor de Dirección y las consultas históricas explícitas conservan su alcance.

## 2. Estados de sesión y calidad

| Estado | Operación autorizada | Efecto en resultados |
|---|---|---|
| PLANNED | Iniciar responsable autorizado | Alumnos esperados pendientes; no ausencias. |
| OPEN | Leer, confirmar, corregir antes de cierre y transferir | Cada presencia se persiste; restantes PENDING. |
| CLOSING | Finalización en curso; sin nuevos registros | No publicar ausencias parciales. |
| CLOSED | Consultar; correcciones por flujo autorizado | Ausencias confirmadas y cierre versionado. |

`quality_status` es independiente: NORMAL o REQUIRES_REVIEW. Una sesión OPEN con incidencia sigue abierta y visible en revisión. Suspensión por calendario conserva historia pero elimina obligación según regla aprobada; no borrar sesión. El job nocturno detecta sesiones pendientes, nunca las cierra como ausentes automáticamente.

```mermaid
stateDiagram-v2
  [*] --> PLANNED
  PLANNED --> OPEN: Iniciar con permiso
  OPEN --> OPEN: Confirmar o transferir
  OPEN --> CLOSING: Confirmar resumen vigente
  CLOSING --> CLOSED: Commit del cierre
  CLOSING --> OPEN: Fallo recuperable sin cierre
  CLOSED --> OPEN: Reapertura administrativa auditada
  CLOSED --> CLOSED: Corrección individual autorizada
```

## 3. Seleccionar e iniciar

El docente ve secciones autorizadas por vigencia; agrupación por turno/nivel y filtros Pendientes/En curso/Finalizadas. Muestra responsable previsto (primer docente) y real. Antes de iniciar: verificar fecha lectiva, matrícula, horario aplicable, permiso y existencia de sesión. Iniciar es atómico: dos usuarios concurrentes obtienen una sesión; solo uno asume responsabilidad. El otro ve quién la tiene y opciones autorizadas de transferencia.

Fijar snapshot del padrón esperado y horario, `opened_by/at`, `owner_id`, `ownership_version`, `session_version`. El estudiante exento se identifica expresamente y queda excluido del cierre de faltas. Si no existe padrón válido, bloquear inicio con explicación administrativa; no abrir una lista vacía por defecto.

## 4. Registrar

QR→preview con fotografía→confirmación, igual disciplina de identidad que puerta. Confirmar exige alumno en snapshot, sesión OPEN, calidad compatible, usuario dueño actual con permiso y preview de esa sesión/versión de propiedad. Un alumno de otra sección se rechaza; no se cambia matrícula por escanear.

Cada confirmación guarda PRESENT y evento; la vista familiar puede mostrar presencia confirmada y sesión aún abierta. Los no registrados siguen PENDING. Guardar inmediatamente en nube, no acumular todo hasta finalizar. Un doble escaneo devuelve ya registrado sin crear un día adicional.

Sin carnet: búsqueda restringida al padrón, verificación de identidad, motivo y preview manual. Retirar un registro incorrecto mientras OPEN exige permiso, motivo, control de versión y evento; vuelve a PENDING, no borra el evento original. Cambiar de alumno implica invalidar y registrar correctamente, nunca reemplazar el ID ocultamente.

## 5. Puntualidad: dos procedimientos, una sesión

El administrador configura un modo para la sección/fecha y queda fijado al abrir:

- `AT_ARRIVAL`: se escanea al entrar al aula; la hora recibida por servidor determina ON_TIME/LATE respecto al umbral del aula.
- `ROLL_CALL`: se pasa lista con alumnos ya dentro. El responsable indica ON_TIME o LATE cuando lo observó; si no puede acreditarlo, `UNDETERMINED`. Nunca clasificar tarde solo por hora de escaneo. Un LATE declarado requiere motivo/observación; hora exacta de llegada opcional, marcada DECLARED.

Base propuesta para colegio: ROLL_CALL, por ser compatible con el primer docente pasando lista. Confirmar modalidad en piloto. Cambiarla no recalcula sesiones anteriores. UNDETERMINED no cuenta como puntual ni como tardío; mostrar cuántos registros no permiten evaluar puntualidad.

## 6. Preparar y finalizar

1. Solicitar resumen de cierre al servidor: padrón/versiones, presentes, pendientes, exentos, problemas de identidad y futuros ausentes con nombres. No confiar en contadores locales.
2. El servidor devuelve `closePreviewId`, versión de sesión/padrón y caducidad (DT: 60 s).
3. Deshabilitar cierre si hay preview QR pendiente: confirmar/cancelar/esperar. No cancelar fichas silenciosamente.
4. Responsable revisa y confirma con idempotency key y versión. La transacción bloquea sesión, comprueba propietario, permisos, ausencia de incidencias abiertas que afecten la integridad de ese registro de aula y versión del resumen. Una incidencia exclusiva de puerta no impide este cierre.
5. Convierte únicamente PENDING esperados en ABSENT; conserva PRESENT/EXEMPT. Anexa evento por resultado cambiado y un evento de sesión cerrada. Guarda quién y cuándo finalizó.
6. Commit atómico; la lista desaparece de Pendientes, permanece en Finalizadas.

Si alguien registra después de preparar el resumen, la versión cambia y el cierre devuelve 409; hay que revisar un resumen nuevo. Cierre y escaneo se serializan por la fila de sesión: no entra un registro después de la decisión de cierre. Para tamaños ordinarios de sección se cierra en una transacción breve; no notificar ni generar archivos dentro. No implementar cierres por lotes que publiquen una sección parcialmente finalizada.

## 7. Interrupción, reemplazo y día siguiente

Al reconectar, recuperar estado desde servidor. Un timeout de cierre consulta por la clave idempotente conocida. Si ya cerró, devolver ese resultado. Si no, recuperar OPEN sin inventar faltas. No hay offline de alumnos/QR/asistencia.

Transferir sesión requiere dueño/ADMIN, receptor con grant vigente, motivo y aceptación explícita del receptor. Hasta aceptar, el dueño anterior mantiene control. Aceptación atómica incrementa ownership_version, invalida previews pendientes y revoca las escrituras del dueño anterior. ADMIN puede forzar toma de control con motivo cuando el dueño no está disponible.

Pasada la jornada, una sesión inconclusa aparece como pendiente histórica en supervisión. Solo tutor/ADMIN puede reconciliarla con evidencia; las horas retrospectivas se distinguen. Nunca completar faltas de ayer al iniciar hoy.

## 8. Después del cierre

Registro ordinario bloqueado para todos, incluido quien lo cerró. Llegada posterior se tramita como solicitud. Tutor de sección/ADMIN decide, verifica fecha/estudiante y estado, actualiza resultado con auditoría. Justificación no cambia ABSENT en PRESENT. Tutor no modifica puerta.

Reapertura global solo ADMIN: vista de impacto, motivo, versión y responsable receptor. Conservar `closure_history`, incrementar ciclo, invalidar resúmenes y marcar como PENDING las ausencias automáticas de ese cierre para nueva verificación; preservar presentes, exenciones y correcciones individuales ya aprobadas. El portal conserva historia y muestra «Registro reabierto/en revisión»; reportes excluyen pendientes del denominador cerrado. Al recerrar no duplicar eventos ya aplicados.

La vista de impacto procede de `reopen-preview`; confirmar exige su ID y la versión sin modificar desde cliente el dueño ni la lista afectada. La calidad en revisión debida únicamente a reapertura permite al responsable realizar la revisión autorizada; no constituye por sí sola una incidencia bloqueante. Un recierre válido termina esa revisión y establece calidad NORMAL si no quedan incidencias de integridad.

El tutor puede revisar solicitudes de su sección. Propuesta conservadora: quien solicita no aprueba su propia solicitud; si coinciden docente y tutor, ADMIN resuelve. Cambiar esa regla requiere decisión registrada, no autoaprobación escondida.
