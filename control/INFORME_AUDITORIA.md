# Informe de auditoría documental v3

**Fecha: 13 de octubre de 2026. Resultado: validación documental y de contratos sin errores detectados.**

La revisión acredita las comprobaciones enumeradas aquí. No acredita que exista una aplicación implementada, que sea apta para producción, ni que un colegio haya aprobado configuraciones o diseños. Los escenarios de aceptación del producto siguen NO EJECUTADOS.

## 1. Qué se comprobó automáticamente

| Comprobación | Resultado |
|---|---|
| Markdown, enlaces locales y anclas | Referencias verificadas y bloques de código cerrados. |
| Identificadores y declaraciones | Requisitos, tareas, superficies y casos sin IDs duplicados ni referencias desconocidas detectadas. |
| Dependencias | Orden válido sin ciclos; ninguna tarea de fase 1 depende de fase 2. |
| Cobertura planificada | Cada requisito tiene tarea principal y casos positivo/negativo; cada superficie tiene brief, diseño e integración. |
| Estado inicial | Todas las tareas PENDING; no se atribuyen diseños aprobados. |
| OpenAPI 3.1.1 | Contrato validado por openapi-spec-validator; operaciones y catálogo corresponden. |
| Esquemas | Componentes y eventos comprobados con JSON Schema 2020-12. |
| Fixtures de contrato | 15 ejemplos sintéticos aceptados/rechazados según lo esperado, incluidos contexto/versión erróneos y campos indebidos. |

El resultado reproducible, versiones de validadores y conteos están en [resultado_validacion.json](resultado_validacion.json). Las instrucciones para repetirlo están en [qa/02_validacion_del_paquete.md](../qa/02_validacion_del_paquete.md).

Cobertura final: **82 requisitos, 161 tareas, 35 superficies, 200 escenarios planificados, 128 operaciones HTTP y 129 componentes de esquema**. De ese total, fase 1 comprende 77 requisitos, 156 tareas y 189 escenarios. Fase 2 permanece separada.

## 2. Revisión de coherencia funcional realizada

| Riesgo revisado | Tratamiento en los documentos |
|---|---|
| Confundir ingreso con presencia en aula | Registros, permisos, métricas y correcciones por contexto; independencia explícita. |
| Generar faltas porque nadie inició o terminó | Estado pendiente y supervisión; ausencia solo por cierre válido o corrección autorizada. |
| Marcar tarde por pasar lista después de la hora | Modalidades AT_ARRIVAL/ROLL_CALL y puntualidad indeterminada; validación institucional pendiente. |
| Dos docentes registrando o cerrando a la vez | Responsable único, transferencia, versiones y transacciones especificadas. |
| Llegada después de cierre | Solicitud y decisión auditada; el registro ordinario permanece cerrado. |
| Tutor modificando ingreso general | Lectura de su ámbito; edición de puerta reservada a ADMIN. |
| Reapertura que borra correcciones | Preview de impacto y conservación de historia/correcciones; ciclo nuevo. |
| Incidente de puerta que paraliza aula | Alcance del incidente explícito; sin bloqueo cruzado automático. |
| Cambio de calendario que altera historia | Preview administrativo, versiones y reconciliación trazable. |
| Portal que cuenta pendientes como faltas | Fórmulas, cobertura visible, estados separados y N/A para denominador cero. |
| Activar fase 2 y enviar avisos antiguos | Fecha de habilitación, destinatarios revalidados y control de replay. |
| Dar por construido lo documentado | Estado inicial pendiente y evidencia real exigida para cerrar tareas. |

También se corrigieron nombres de campos del contrato de apoderados, control de versión de horarios, identificación del alumno en reportes, punto de puerta en el contexto y dependencias de diseño de carnets/PDF. La revisión es de la especificación; los controles deberán demostrarse con pruebas de implementación.

## 3. Lo que falta y dónde se resuelve

- Construir el producto siguiendo el backlog; generar migraciones y código desde los contratos, verificando la compatibilidad elegida en la fundación.
- Ejecutar pruebas reales de permisos, concurrencia, errores, restauración, cámara, carga y accesibilidad. Los mocks no acreditan integridad de PostgreSQL.
- Acceder a Stitch MCP en el editor, generar diseños, obtener aprobación de revisiones e integrar/validar interfaces.
- Resolver los 12 pendientes institucionales del [documento 20](../docs/20_decisiones_pendientes_y_riesgos.md) antes del hito correspondiente.
- Realizar piloto, capacitación, aceptación y transferencia; no están hechos por incluir un manual.

Este paquete no promete cero defectos, gratuidad permanente, entrega garantizada de mensajes ni superioridad frente a otro software. Define resultados comprobables para que el equipo pueda demostrar su calidad.

## 4. Alcance del validador

Detecta incoherencias estructurales, de trazabilidad y de esquemas; no demuestra por sí solo toda la corrección semántica de la documentación. Las reglas de negocio, autorización y transacciones requieren revisión y pruebas del producto. Cambios posteriores obligan a repetir las comprobaciones afectadas y actualizar este informe con evidencia nueva.
