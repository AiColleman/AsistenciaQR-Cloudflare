# Evidencia T-UX-03-I — Estructura escolar y configuración

**Estado:** IN_PROGRESS.
**Fecha:** 2026-11-05.
**Aprobación:** «estas trabajando bajo la metodologia odd de gentle ai verdad?, implemena esa pantalla» aprueba revisión 02 de escritorio. T-UX-03-D cerrada primero en `4d016e6`.
**Especificación:** `odd/tasks/st-03-estructura-integrada.md`, S1–S6, mismo ID de backlog.

## Alcance y verificación prevista

Integración del espacio del administrador con configuración, catálogos, años, secciones y asignaciones de salón reales. Mantener identidad anual del grupo, historial, permisos, versiones y recuperación idempotente. Comprobar estados de grupo duplicado, salón ocupado, año cerrado, datos usados, vacío y errores reales. Verificar integridad/concurrencia con PostgreSQL local y recorrido cliente con DOM simulado, sin servidor web completo por prueba.

Dos unidades acotadas de la misma tarea implementan servidor y cliente en superficies disjuntas; el padre conserva Git, trazabilidad, comprobación de integración y cierre. Por riesgo 1–4 se requiere verificación independiente en copia temporal antes de la entrega. RDD global OFF confirmado; no activar.

No hay resultados finales todavía. Móvil y SMTP real permanecen postergados. Este pedido no autoriza inspección visual automática, push ni despliegue. La aprobación final de la pantalla integrada sigue pendiente.

## Implementación y comprobación propia

Servidor: siete adaptadores HTTP, servicio de estructura completado y transacción explícita que comparte persistencia de cambios, auditoría y replay idempotente. Lee asignaciones/historial, completa catálogos y metadatos de sección anual, conserva versiones, rechaza cambios de año cerrado y serializa asignaciones concurrentes. Migración045 agrega estado activo a nivel/grado/turno sin borrar relaciones. Aplicada con migrador existente tras comprobar destinos loopback y único pendiente045.

Cliente: entrada Estructura escolar del administrador, incluso sin secciones; configuración y catálogos paginados, secciones, asignación/finalización/historial de salón, revisión y confirmación, mensajes seguros y reintento con clave/cuerpo conservados. Respeta los demás perfiles, su memoria de contexto y los formularios durante actualización de sesión. Referencia visual aprobada: revisión02; no se inspecciona nuevamente el navegador.

RED observado: servidor reprodujo cuatro fallos de servicio; cliente9fallidas/12correctas antes de implementación. Las pruebas de protección HTTP se agregaron después de la primera implementación; no se atribuye un RED que no ocurrió.

Comandos repetidos por el padre:
- `npx vitest run tests/unit/structure-http.test.ts tests/integration/structure-st03.test.ts tests/integration/structure-sch-01.test.ts tests/integration/structure-sch-02.test.ts`:38/38 PASS, cuatro archivos; módulo nuevo de base de datos1808ms.
- `npx vitest run tests/unit/structure-client.test.ts tests/unit/workspace.test.ts`:26/26 PASS, dos archivos.
- `npm run typecheck`:PASS.
- Comprobaciones propias de escritores: sintaxis de ambos JavaScript y `git diff --check` PASS.

Evaluación nativa de riesgo: high/unassessable por archivos ajenos sin seguimiento que exigen declaración de inventario; no se reduce el riesgo. RDD global OFF: sin iniciar revisión nativa. Verificación independiente todavía pendiente. Parser YAML opcional no disponible en el entorno del escritor; contratos revisados estructuralmente. Sin build ni suite global por regla de pruebas enfocadas. Risk: items1–4 (persistencia, permisos, contrato compartido y concurrencia).
