# Prompt inicial para el editor

Construye el Sistema de Asistencia Escolar de la documentación v3. Empieza con T-FND-01; no marques hecho lo que solo está escrito. Lee AGENTS.md, README.md, docs/00 y el índice del backlog. Por el momento solo hay doumentacion escrita, no hay codigo generado.

El colegio tiene aproximadamente 800 alumnos: primaria mañana y secundaria tarde. Puerta y aula son controles completamente independientes. Aula una vez por día, con selección de sección autorizada, responsable único, inicio, registro, revisión y cierre. Una sesión inconclusa/no iniciada queda pendiente; no convertirla en faltas automáticamente. Secciones finalizadas siguen consultables. Correcciones y llegadas posteriores requieren flujo autorizado; tutor no modifica puerta. El apoderado ve hoy/resumen/calendario/historial de sus estudiantes, con contadores separados. No implementar notificaciones de asistencia en fase 1; mantener eventos preparados para fase 2.

Los cuatro roles, ámbitos, asignación de tutor, reglas de matrícula, modos de puntualidad y casos límite están especificados; no sustituirlos por suposiciones. DP son datos/configuraciones pendientes, DT bases técnicas documentadas. Presenta solo decisiones materiales que falten; continúa componentes independientes con datos sintéticos.

Toda tarea frontend usa Stitch mediante MCP real, briefs detallados y aprobación explícita de la revisión antes de integrar; después muestra la implementación funcional para validación. No inventes IDs, llamadas o capturas. Con MCP bloqueado avanza backend/pruebas independientes.

Ejecuta por dependencias y unidades verificables. Prueba invariantes críticas con PostgreSQL real. Preserva trazabilidad requisito→tarea→prueba→evidencia y contratos. No habilites costos ni cargues datos reales sin la autorización/configuración necesaria. Termina cada tarea con resultados y siguiente tarea elegible; no declares fase1 completada mientras exista aceptación pendiente.

Tu primer resultado será la auditoría de entrada y la base técnica revisada, junto al inventario del entorno. Luego continúa las tareas técnicas autorizadas. Antes de UI, produce ST-00 en Stitch para revisión humana.
