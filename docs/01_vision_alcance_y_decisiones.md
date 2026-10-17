# 01. Visión, alcance y decisiones

Versión 3.0 · 13 de octubre de 2026 · Especificación para construcción. No acredita implementación, aprobación visual ni puesta en producción.

## 1. Propósito

Entregar a un colegio de aproximadamente 800 estudiantes de primaria y secundaria un sistema independiente de control de ingreso y asistencia diaria en aula. Facilitar registros verificables, supervisión del personal y consulta familiar, con integridad de datos y continuidad operativa. Ebbiner fue exclusivamente una referencia comercial: no es proveedor, dependencia, fuente de datos ni destino de integración.

El proyecto pertenece al curso de servicio social. Su evaluación debe incluir utilidad institucional, capacitación y transferencia, además de calidad técnica. No se presume un contrato, presupuesto o aceptación institucional que no se haya obtenido.

## 2. Acuerdos confirmados de esta conversación

| ID | Acuerdo | Consecuencia |
|---|---|---|
| DEC-01 | Sistema independiente, especializado en asistencia. | Sin integración con Ebbiner ni copia de su identidad. |
| DEC-02 | Aproximadamente 800 estudiantes; primaria por la mañana y secundaria por la tarde. | Configuración diferenciada por nivel/turno; no reutilizar 07:45/09:00 como horarios confirmados. |
| DEC-03 | Puerta y aula son controles separados. | Ninguno crea, exige o completa el registro del otro. |
| DEC-04 | En aula se toma asistencia una vez al día. | Una sesión por sección/jornada; sin asistencia por curso. |
| DEC-05 | Se prefiere al primer docente; cualquier personal con permiso y ámbito puede registrar. | Delegación y reemplazos verificables; no acceso público al escáner. |
| DEC-06 | Cuatro roles: administrador, docente, personal de control y apoderado. | Tutor de sección es una asignación del docente, no un quinto rol. |
| DEC-07 | Sesión de aula: iniciar, registrar, revisar y finalizar. | Al cerrar se bloquea el escaneo ordinario. |
| DEC-08 | La sección finalizada deja de estar pendiente, pero permanece consultable. | No se borra ni se oculta su evidencia. |
| DEC-09 | Una sesión en curso conserva avance; una sesión sin completar no genera faltas por abandono. | Guardado por registro, recuperación de conexión y supervisión de pendientes. |
| DEC-10 | Llegadas posteriores y correcciones se tramitan con control del tutor/administrador. | No reapertura ordinaria por cualquier docente. |
| DEC-11 | Tutor y administrador consultan responsables, tiempos e historial; tutor solo su ámbito. | Supervisión trazable y permisos por sección. |
| DEC-12 | Portal familiar: hoy, resumen, calendario e historial; solo estudiantes vinculados. | Contadores separados de puerta y aula. |
| DEC-13 | Notificaciones automáticas de asistencia en tiempo real son fase 2. | Fase 1 guarda eventos y permite consulta; no envía avisos de asistencia por push, WhatsApp, SMS o correo. |
| DEC-14 | Frontend generado directamente por Codex desde la landing aprobada, con revisión visual humana. | Briefs, revisiones y evidencias por superficie; no diseños declarados aprobados de antemano. |
| DEC-15 | El paquete v2 es referencia, no límite ni norma concurrente. | Esta v3 sustituye sus reglas incompatibles para el nuevo desarrollo. |

## 3. Alcance completo de fase 1

Identidad; roles/ámbitos; estructura escolar y calendario; matrícula histórica; estudiantes/fotos; apoderados verificados; carnets QR; ingreso general; sesiones de aula; reemplazos; cierre; exenciones y justificaciones; solicitudes y correcciones; comparación interna; paneles por rol; portal familiar; importaciones; reportes; auditoría; configuración; copias/restauración; monitoreo; documentación de uso; pruebas y piloto.

Se prepara el contrato de eventos y la separación de canales para fase 2. El correo estrictamente necesario para invitaciones/recuperación de cuenta puede existir en fase 1; no se utiliza como notificación de asistencia. Esta distinción debe mantenerse en interfaz, contratos, pruebas y costos.

## 4. Fuera de fase 1

Notificaciones de asistencia, notas, pagos, matrícula comercial, control por curso, salidas, geolocalización continua, reconocimiento facial, torniquetes, app nativa, IA predictiva y SaaS para múltiples colegios. Se conserva `school_id` para consistencia, sin construir administración multiinstitucional. No existe obligación de migrar a AWS/GCP/Azure en fase 2: esa fase significa comunicación, no migración automática de nube.

## 5. Autoridad y cambio

Instrucciones posteriores del propietario > DEC confirmadas > reglas normativas de esta v3 > contratos/datos > tareas > ejemplos. Los cambios se registran por ADR y análisis de impacto; no resolver contradicciones silenciosamente por orden de lectura. Una decisión del colegio necesaria para datos reales se registra con responsable y evidencia.

Los detalles de implementación adoptados en `docs/adr/` son decisiones técnicas propuestas por el redactor (DT), no citas atribuidas al usuario. Pueden ejecutarse como base técnica reversible una vez revisados en la tarea inicial. Las decisiones de producto pendientes (DP) no se inventan ni bloquean partes independientes.

## 6. Éxito y límites

Medir durante piloto: tiempo de registro, sesiones terminadas, registros corregidos, discrepancias revisadas, porcentaje de familias vinculadas y recuperación comprobada. Meta: cubrir el 100 % de los requisitos de fase 1 mediante evidencia verificable; no prometer cero defectos ni disponibilidad contractual sin servicio contratado.

No importar el supuesto estado «1/176 completado» de v2. Este paquete inicia con todas las tareas pendientes. Si existe código, el agente debe inventariarlo y demostrar equivalencia antes de reutilizarlo.
