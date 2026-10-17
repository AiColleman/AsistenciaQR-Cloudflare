# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

El personal del colegio y los apoderados tienen igual prioridad en el acceso, confirmado por el propietario el 2026-10-17. El producto sirve a cuatro roles: `ADMIN`, `TEACHER`, `CONTROL_STAFF` y `GUARDIAN`.

- Administrador: configura, asigna permisos y supervisa la operación institucional.
- Docente: registra asistencia en secciones autorizadas; la tutoría es una asignación adicional, no otro rol.
- Personal de control: opera puerta y, cuando tiene permiso de sección, aula.
- Apoderado: consulta información de los estudiantes con vínculo verificado y presenta solicitudes autorizadas.

Los estudiantes no necesitan una cuenta propia para el registro. Una cuenta individual puede tener varios roles autorizados. Seleccionar un contexto visual no concede permisos.

## Product Purpose

Controlar el ingreso al colegio y la asistencia diaria en aula para una institución de aproximadamente 800 estudiantes. Facilitar registros verificables, supervisión institucional y consulta familiar, conservando integridad e historial.

El éxito se demuestra con recorridos funcionales y evidencia de uso; no se presume aprobación institucional ni puesta en producción a partir de una propuesta visual.

## Positioning

El producto distingue dos controles independientes: ingreso general y asistencia diaria en aula. Ninguno crea ni exige el registro del otro. Conserva contexto, responsabilidad y correcciones auditadas en lugar de deducir asistencia de un escaneo aislado.

Es un sistema independiente para un colegio, sin integración con Ebbiner ni funciones de matrícula comercial, notas o pagos.

## Operating Context

- Primaria por la mañana y secundaria por la tarde; los horarios exactos son configurables y no deben inventarse.
- Uso operativo frecuente en celular y laptop; los recorridos de acceso deben servir por igual al personal y a las familias.
- Aula se registra una vez al día por sección académica anual; el salón físico no identifica al grupo.
- Una sesión de aula se inicia, registra, revisa y finaliza. Sesión no iniciada o incompleta significa pendiente, sin faltas automáticas.
- El portal familiar ofrece hoy, resumen, calendario e historial únicamente de estudiantes vinculados.

## Capabilities and Constraints

- El recorrido de acceso previsto es portada pública → inicio de sesión → contexto autorizado de la cuenta. Recuperación, invitación y MFA son recorridos relacionados con identidad.
- Puerta y aula conservan registros y permisos independientes. Solo el responsable actual registra o cierra una sesión de aula.
- El tutor supervisa su sección y atiende correcciones autorizadas de aula; no adquiere permiso para editar puerta.
- Un QR detectado no acredita una operación guardada. Las acciones requieren identidad verificada, revisión/confirmación y respuesta real del servidor antes del éxito.
- La API debe revalidar cuenta, permisos, ámbito y vigencia; ocultar controles no es autorización.
- No hay notificaciones de asistencia en fase 1. El correo necesario para identidad puede configurarse, sin convertirlo en un canal de avisos de asistencia.
- No usar datos reales de menores en IA, ejemplos, memoria externa o capturas públicas. Credenciales y archivos privados no se exponen al cliente ni en URLs.
- Fuera del alcance actual: aplicación nativa, reconocimiento facial, geolocalización continua, salidas y control por curso.

## Brand Commitments

La referencia institucional aprobada es `public/landing/index.html`, con la fotografía existente `public/landing/unnamed.webp`. La identidad utilizada es I.E.P. María Parado de Bellido, Ayacucho; no inventar otro nombre, escudo ni datos institucionales.

El propietario pide una interfaz profesional, con identidad propia y sin apariencia genérica. ST-01 revisión 06 fue aprobada para integrar el 2026-10-17. Las demás pantallas conservan aprobación independiente. Las decisiones visuales y de trabajo reutilizables están en [design/frontend-decisions.md](design/frontend-decisions.md).

## Evidence on Hand

- `docs/01_vision_alcance_y_decisiones.md`: alcance y acuerdos de producto.
- `docs/03_actores_roles_y_permisos.md`: roles, permisos y ámbitos normativos.
- `docs/04_catalogo_de_requisitos.md`: requisitos funcionales y de calidad.
- `docs/15_experiencia_y_stitch_mcp.md`: experiencia y aprobación de diseño.
- `control/estado_implementacion.md`: estado de tareas con sus evidencias; las introducciones históricas del paquete no sustituyen este registro.
- `public/landing/index.html`: portada de referencia aprobada, con interacciones demostrativas, no autenticación.
- `public/design/st-01/revision-06.html`: referencia de acceso aprobada; sus estados de muestra no acreditan autenticación real. Aprobación y límites en `design/ST-01/revision-06.md`.

No fabricar testimonios, resultados de piloto, niveles de disponibilidad, fechas de fundación ni certificaciones.

## Product Principles

1. Distinguir puerta, aula, fecha y sección antes de actuar.
2. Mostrar estados verdaderos: pendiente no es ausencia; un error no equivale a cero registros.
3. Dar a personal y familias un acceso comprensible y sin privilegios implícitos.
4. Conservar responsabilidad, historial y recuperación al corregir o interrumpir una operación.
5. Mostrar únicamente la información necesaria para el ámbito autorizado.

## Accessibility & Inclusion

Interfaz en español de Perú, con objetivo WCAG 2.2 AA aplicable, sin afirmar certificación automática. Uso con teclado, foco visible, etiquetas claras y significado independiente de color o sonido. Las acciones críticas deben seguir disponibles en móvil estrecho; los errores necesitan recuperación comprensible y contexto conservado cuando corresponda.
