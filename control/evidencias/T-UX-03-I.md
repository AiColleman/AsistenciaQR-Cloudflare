# Evidencia T-UX-03-I — Estructura escolar y configuración

**Estado:** REVIEW (implementación y verificación funcional completas; aceptación visual integrada pendiente).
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

## Verificación independiente y entrega

**Código:** `d296b4d385e79c3127ee07e87fe009f41b1fea29` (`feat(school): integrate school structure workspace`). Cierre de diseño previo: `4d016e6`.

Verificador independiente en copias temporales de los commits exactos: candidato64/64 pruebas y tipos PASS; baseline de SCH01/SCH02/workspace25/25 PASS. S1: integración aprobada y navegación DOM comprobadas, fidelidad visual pendiente del propietario. S2: uniones de datos y paginación reales PASS. S3: catálogos, actualizaciones, desactivación auditada e historial PASS. S4: duplicados, salón ocupado, año cerrado, vacío/error y autorización PASS. S5: replay, hash de cuerpo, concurrencia, rollback y éxito después del commit PASS; snapshots de datos, auditoría y replay permanecen idénticos tras rechazos. S6: límites de inspección y entorno respetados. Sin bloqueos atribuibles al cambio.

Pruebas adicionales independientes:3/3 recorridos DOM→cliente→HTTP→PostgreSQL, navegación de administrador sin contextos, paginación y rechazos de sesión vencida/colegio ajeno/MFA incompleto. Snapshot ampliado:1/1 PASS con dos probes ajenos omitidos deliberadamente por filtro. Se incorporan los3probes portables en `tests/integration/structure-st03-boundary.test.ts`; ejecución del padre3/3 PASS (1387ms), seguida de `npm run typecheck` PASS. Total distinto de la entrega:67 pruebas enfocadas correctas. No se suman reejecuciones como pruebas nuevas.

Parser YAML opcional no disponible sin instalar paquetes: no ejecutado; revisión estructural de contratos realizada. Sin build/suite global ni revisión móvil, conforme al alcance. No se abrió navegador ni se generaron capturas durante la integración. Sin push/despliegue o SMTP externo.

T-UX-03-I queda REVIEW por revisión visual del propietario sobre la implementación real; no se inventa aceptación completa ni se inicia T-UX-04-D. Risk: items1–4 (persistencia, autorización, contrato compartido y concurrencia). La serialización por colegio reduce concurrencia de configuración para conservar integridad; no afecta al registro operativo independiente de asistencia.

## E3 · Revisión 03 · 2026-11-30

El propietario autorizó la integración del [diseño de Estructura escolar](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM?node-id=183-129) y precisó que se use la barra lateral de la aplicación. Aprobación `784e706` e integración `e56e367`. `SchoolStructureScreen` está montada dentro de `WorkspaceShell` para ADMIN. El contenido muestra secciones agrupadas con filtros e historial de salón y reúne los catálogos en su propia vista. Las filas responden al puntero y al foco.

- Crear, editar, asignar y finalizar una vigencia abren un panel superpuesto con revisión antes de confirmar. El check verde animado aparece tras la respuesta aceptada por el contrato. El sistema respeta movimiento reducido. El año cerrado mantiene la consulta del historial.
- El cliente nativo conserva rutas, DTO, fecha escolar del servidor, ámbito por colegio y escrituras versionadas. Ante una respuesta incierta conserva el cuerpo y UUID para reintentar la misma operación. El módulo anterior de estructura y el backend conservan sus archivos.
- Regresión enfocada `npm.cmd test -- tests/unit/structure-http.test.ts` 9/9 PASS. Tipado final PASS. Las reejecuciones de tipado permitieron resolver la adaptación inicial del transporte clásico a ESM. Los cambios de interacción son de presentación y la verificación independiente confirmó S2–S6 y S8 en código, sin repetir el conjunto HTTP.
- La revisión visual de la puesta en pantalla queda a solicitud del propietario. El siguiente módulo de E3 es Horarios y calendario.

`Risk: items 2, 3, 4` · acceso a configuración, consumo de contratos compartidos y recuperación idempotente.

## Retiro de la pantalla · 2026-11-30

«ENTONCES ELIMINA ESTRUCTURA ESCOLAR». La navegación de Administración y del espacio legado retiran ST-03. Dirección crea y edita años en **Horarios y calendario → Administrar años**. El padrón confirmado crea los grados y secciones faltantes para el año elegido, con los niveles y turnos que ya tiene el colegio.

El control usa el API de años existente y está disponible con el calendario vacío. La edición requiere versión y motivo. El diálogo centrado confirma el guardado con un check. El enlace legado abre el calendario del mismo colegio para un rol ADMIN autorizado.

Regresión enfocada `npm.cmd test -- tests/unit/structure-http.test.ts` 9/9 PASS. `npm.cmd run typecheck`, validación de sintaxis del JavaScript modificado y `git diff --check` PASS. La revisión independiente de fuente confirmó permisos, recuperación del guardado y retiro de los accesos. Las expectativas legadas se actualizaron para la próxima ejecución autorizada. Verificación visual a solicitud del propietario. Cambio local.

`Risk: items 2, 4` · comprobación del colegio y rol en el enlace legado, recuperación de guardados contra el API existente.
