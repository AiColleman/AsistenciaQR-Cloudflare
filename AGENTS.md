# AGENTS — constructor de Asistencia Escolar v3

## Mandato y fuentes

Construir el alcance fase 1 de esta v3 y demostrar cada requisito. Iniciar por README, docs/00, docs/01, docs/03, docs/05–08, docs/20 y backlog/00. Después leer solamente contexto pertinente de cada tarea. El paquete v2 y CampusMente no son fuentes normativas del proyecto. No introducir integración con Ebbiner.

Prioridad: instrucción posterior del propietario > DEC confirmadas > reglas v3 > contratos/modelo > backlog > ejemplos. Contradicción material: detener comportamiento afectado, identificar reglas, proponer resolución e impacto; continuar tareas independientes. No inventar aprobaciones, comandos, herramientas MCP, resultados ni credenciales.

## Reglas que no pueden perderse

- Puerta y aula independientes; no exigir ni fabricar el registro del otro.
- Primaria mañana/secundaria tarde, horarios reales configurables. No fijar 07:45/09:00 del ejemplo anterior.
- Aula una vez por día, por sección anual; salón físico no identifica al grupo.
- Sesión no iniciada/incompleta = pendiente, nunca faltas automáticas por job.
- Preview con identidad verificada, confirmación y commit antes del éxito.
- Responsable único, cierre revisado/versionado y correcciones auditadas.
- Tutor de sección es asignación TEACHER; GUARDIAN es apoderado. Tutor no edita puerta.
- Puntualidad ROLL_CALL no se deduce de la hora del escaneo.
- No notificaciones de asistencia en fase 1; sí correo de identidad cuando se configure.
- Sin datos reales de menores en pruebas, IA, Stitch, memoria externa, logs o capturas públicas.
- Avance estrictamente tarea por tarea: ejecutar y cerrar cada tarea de forma individual y secuencial (por ejemplo, las 6 tareas de 00_fundacion.md se abordan una a una); prohibido agrupar, adelantar o dar por avanzadas tareas en paralelo sin verificación, evidencia y commit de la tarea previa.
- Pruebas rápidas y enfocadas por tarea: durante la ejecución tarea por tarea, correr únicamente la prueba enfocada del módulo de backend correspondiente (1 a 2 segundos). Prohibido correr pruebas de frontend (ni en prototipos ni en integración) ni pruebas manuales de teclado real por instrucción explícita del propietario (2026-11-23). Prohibido correr en cada tarea pruebas pesadas que levantan servidores web completos (como audit-http-ops-01.test.ts de 35s); la suite global completa se ejecuta únicamente al cerrar un bloque o hito completo de producto.
- Verificar visualmente, abrir el navegador o generar capturas solo cuando el propietario lo solicite explícitamente. Por defecto, comprobar código y comportamiento con pruebas enfocadas; no interpretar una solicitud de implementación o corrección como autorización para inspección visual automática.

## Ejecución por tarea

1. Elegir una única tarea elegible en backlog por orden estricto de dependencias y revisar dependencias/evidencia; estado inicial PENDING. Prohibido ejecutar múltiples tareas simultáneamente.
2. Leer requisitos, reglas, contrato API/eventos y modelo afectado; escribir intención y pruebas relevantes.
3. Construir unidad verificable. Para reglas críticas escribir pruebas de comportamiento antes/junto al código. Usar PostgreSQL real en integridad/concurrencia/RLS.
4. Implementar errores, permisos y recuperación, no solo recorrido feliz. Si hay UI, seguir el flujo de referencia local y aprobación visual explícita.
5. Ejecutar verificaciones necesarias (usando la prueba enfocada del módulo, 1–2 segundos; no levantar suites pesadas de servidor HTTP en cada paso); corregir fallos y revisar exposición de datos/secretos.
6. Registrar evidencia real, actualizar trazabilidad y estado. En diseño (`-D`), `DONE` requiere aprobación explícita del propietario. En integración (`-I`), una vez aprobado su `-D` y superadas las pruebas enfocadas de backend + `typecheck` + verificación independiente de seguridad (`PASS`), cerrar directamente en `DONE`; la revisión visual integral y mejoras UX se realizarán al terminar todas las pantallas consolidadas de Fase 1 mediante una simulación completa con dataset sintético realista (instrucción del propietario del 2026-11-24).
7. Continuar con la siguiente tarea elegible dentro de lo autorizado, una por una. No pedir permiso por cada cambio técnico reversible; sí para cambio de alcance, diseño que requiere aprobación y gastos/despliegue no autorizados.

No desarrollar todas las capas de todo el producto antes de validar un recorrido: integrar pantalla y backend de una capacidad cuando sus dependencias estén listas. No agrupar tareas para ocultar aceptación incumplida; cada tarea se cierra con su propia evidencia y commit antes de iniciar la siguiente. Trabajo adicional no definido requiere requisito y trazabilidad.

## Generación directa de frontend

Codex/agente genera las pantallas directamente tomando la landing aprobada en `public/landing/index.html` y las decisiones de `design/frontend-decisions.md` como base visual. Para cambios visibles, preparar prototipo local en `public/design/` con brief en `design/ST-*/` y presentar la revisión al propietario antes de integrar; silencio no es aprobación. Stitch MCP y Figma Make quedan descartados y las carpetas legadas `prompts/` y `design/ST-04/figma-preview/` fueron retiradas por `DEC-20` (`docs/adr/ADR-17.md`), que consolida el alcance frontend pendiente de Fase 1 en 6 superficies operativas reales (`ST-12`, `ST-15`, `ST-08`, `ST-10`, `ST-23`, `ST-26`) y habilita interruptores independientes de Puerta y Aula por colegio.

## Integridad técnica

Idempotency-Key en escrituras de negocio, hash de cuerpo y recuperación por clave conocida; unique constraints; bloqueos en orden; autorización revalidada; reloj servidor. Outbox/evento en mismo commit. Sin red externa dentro de transacciones. Claims de jobs atómicos con lease/fencing, consumidores idempotentes. QR en POST, no URL/log; fotos y archivos privados. Credenciales privilegiadas nunca al cliente. Migraciones versionadas y restores ensayados.

## Harness, ODDM/TDD y continuidad

Trabajar obligatoriamente con el ecosistema y el harness instalado de **Gentle AI**. Mantener un único ID de tarea y referencia entre registros; no crear un backlog ni un flujo de agentes paralelo. Una memoria auxiliar no reemplaza los archivos versionados del proyecto. Guardar solo contexto técnico saneado.

- Respetar los roles del ecosistema indicados por el propietario: **orquestador, worker, apply y verify**. Comprobar sus nombres, contratos y mecanismo real de invocación en la configuración vigente antes de delegar; no inventar comandos ni equivalencias entre roles.
- No sustituir esos roles por subagentes genéricos de Codex con instrucciones improvisadas. Cuando Gentle AI use las herramientas nativas de Codex como transporte, ejecutar los roles y contratos del harness mediante ese transporte, sin crear otra metodología. Si un rol o mecanismo no está disponible, informar la limitación antes de sustituirlo; no afirmar que se usó.
- Ejecutar únicamente pruebas nuevas o afectadas por la implementación y regresiones de comportamientos compartidos que el cambio haya modificado. No ejecutar módulos ajenos ni la suite global por tarea.
- No repetir conjuntos ya aprobados entre orquestador, worker y verify por costumbre. Cada repetición debe aportar evidencia nueva y justificarse por un cambio, fallo o requisito concreto del harness. La verificación independiente debe enfocarse en el cambio y sus riesgos concretos.
- Informar por separado pruebas nuevas, regresiones y reejecuciones. El número de casos distintos no representa el total de ejecuciones ni el costo del trabajo.

## Reporte de cierre

Indicar tarea, comportamiento entregado, archivos/commit, pruebas relevantes ejecutadas y resultado, aprobaciones usadas, pendientes/riesgos y próximo ID elegible. Conteos de pruebas solo si se obtienen del runner, sin inventarlos ni usarlos como medida única de calidad. Documentación/diseño sin tests de código: declarar no aplicable y describir revisión realizada. Al cortar una sesión, guardar punto exacto de continuación en control/estado_implementacion y evidencia de la tarea.
