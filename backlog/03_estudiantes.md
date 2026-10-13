# Backlog — 03 estudiantes

Estado inicial de todas las tareas: PENDING. El orden por dependencias del índice prevalece sobre el orden visual de este archivo. No ejecutar fase 2 por terminar fase 1.

## T-STU-01 — Gestión de estudiantes

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-01

**Dependencias:** [T-SCH-01](02_estructura.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Crear/editar/desactivar con código único y control de versión, sin borrar historia.

**Lectura necesaria:** [09](../docs/09_datos_maestros_importacion_y_carnets.md), [12](../docs/12_modelo_de_datos_y_transacciones.md).

**Pasos de implementación:**

1. Resolver el comportamiento: Crear/editar/desactivar con código único y control de versión, sin borrar historia.
2. Implementar reglas y validaciones del caso: Desactivar impide nuevos registros y conserva consulta histórica autorizada.
3. Implementar/verificar operaciones `listStudents`, `createStudent`, `getStudent`, `updateStudent`, `deactivateStudent`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-01-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Desactivar impide nuevos registros y conserva consulta histórica autorizada.

**Negativo/fallo obligatorio:** Código duplicado y edición obsoleta se rechazan.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.

## T-STU-02 — Fotografía privada

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-02

**Dependencias:** [T-STU-01](03_estudiantes.md), [T-IAM-03](01_identidad.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Validar, recodificar, retirar EXIF y mostrar miniatura bajo autorización.

**Lectura necesaria:** [09](../docs/09_datos_maestros_importacion_y_carnets.md), [14](../docs/14_seguridad_privacidad_y_continuidad.md).

**Pasos de implementación:**

1. Resolver el comportamiento: Validar, recodificar, retirar EXIF y mostrar miniatura bajo autorización.
2. Implementar reglas y validaciones del caso: Foto permitida se visualiza solo por actor autorizado con URL breve.
3. Implementar/verificar operaciones `uploadPhoto`, `getPhoto`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-02-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Foto permitida se visualiza solo por actor autorizado con URL breve.

**Negativo/fallo obligatorio:** Archivo malicioso, foto ajena o URL vencida no se entrega.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.

## T-STU-03 — Matrícula histórica

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-03

**Dependencias:** [T-STU-01](03_estudiantes.md), [T-SCH-01](02_estructura.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Vincular estudiante a sección con rango efectivo sin solapamiento.

**Lectura necesaria:** [02](../docs/02_glosario_y_modelo_escolar.md), [09](../docs/09_datos_maestros_importacion_y_carnets.md), [12](../docs/12_modelo_de_datos_y_transacciones.md).

**Pasos de implementación:**

1. Impedir rangos de matrícula incompatibles con constraint/transacción real.
2. Separar vigencia nueva de snapshots de controles abiertos.
3. Implementar/verificar operaciones `createEnrollment`, `changeEnrollment`, `listEnrollmentHistory`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-03-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Cambio de sección futuro no mueve asistencias pasadas.

**Negativo/fallo obligatorio:** Matrícula incompatible o cambio silencioso del padrón abierto se rechaza.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.

## T-STU-04 — Preview de importación

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-04

**Dependencias:** [T-STU-03](03_estudiantes.md), [T-STU-02](03_estudiantes.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Validar estudiantes/matrículas/vínculos/asignaciones/calendario y fotos antes de mutar.

**Lectura necesaria:** [09](../docs/09_datos_maestros_importacion_y_carnets.md).

**Pasos de implementación:**

1. Resolver el comportamiento: Validar estudiantes/matrículas/vínculos/asignaciones/calendario y fotos antes de mutar.
2. Implementar reglas y validaciones del caso: Preview enumera altas, modificaciones y rechazos por fila.
3. Implementar/verificar operaciones `createUploadTicket`, `previewImport`, `getImport`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-04-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Preview enumera altas, modificaciones y rechazos por fila.

**Negativo/fallo obligatorio:** Fórmulas/macros, encabezados incompatibles y cruces de colegio se rechazan.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.

## T-STU-05 — Commit de importación

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-05

**Dependencias:** [T-STU-04](03_estudiantes.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Aplicar selección explícita, revalidar y mantener idempotencia por fila/job.

**Lectura necesaria:** [09](../docs/09_datos_maestros_importacion_y_carnets.md), [12](../docs/12_modelo_de_datos_y_transacciones.md).

**Pasos de implementación:**

1. Resolver el comportamiento: Aplicar selección explícita, revalidar y mantener idempotencia por fila/job.
2. Implementar reglas y validaciones del caso: Reintentar commit no duplica alumnos y devuelve informe reproducible.
3. Implementar/verificar operaciones `getImport`, `commitImport`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-05-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Reintentar commit no duplica alumnos y devuelve informe reproducible.

**Negativo/fallo obligatorio:** Cambios desde preview no se sobrescriben; filas rechazadas no desaparecen del informe.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.

## T-STU-06 — Promoción y cierre anual

**Fase:** 1 · **Tipo:** IMPLEMENTATION · **Estado:** PENDING

**Requisitos:** RF-STU-06

**Dependencias:** [T-STU-03](03_estudiantes.md), [T-SCH-04](02_estructura.md), [T-OPS-03](12_operacion.md), [T-FND-03](00_fundacion.md), [T-FND-04](00_fundacion.md), [T-FND-05](00_fundacion.md)

**Objetivo:** Crear matrículas del nuevo año mediante simulación y aprobación, conservando origen.

**Lectura necesaria:** [02](../docs/02_glosario_y_modelo_escolar.md), [09](../docs/09_datos_maestros_importacion_y_carnets.md).

**Pasos de implementación:**

1. Resolver el comportamiento: Crear matrículas del nuevo año mediante simulación y aprobación, conservando origen.
2. Implementar reglas y validaciones del caso: Promoción genera nuevo grupo anual e historial anterior consultable.
3. Implementar/verificar operaciones `closeYear`, `previewPromotion`, `commitPromotion`, con autorización por objeto y errores del contrato.
4. Ejecutar el escenario positivo y el negativo TC-STU-06-P/N, más casos cruzados pertinentes.
5. Actualizar contratos/documentación si hubo ajuste autorizado y registrar evidencia reproducible.

**Aceptación positiva:** Promoción genera nuevo grupo anual e historial anterior consultable.

**Negativo/fallo obligatorio:** No copia asistencias ni elimina año anterior al promover.

**Entregables:** Implementación/configuración del comportamiento y pruebas proporcionales; Migración/contrato actualizado cuando corresponda; evidencia de resultado.

**Evidencia y cierre:** registrar commit/archivos, comandos ejecutados, entorno, resultados, límites y próxima tarea elegible. No inventar pruebas realizadas ni aprobaciones. Si es diseño/documentación sin código, justificar pruebas no aplicables y registrar comprobaciones reales. Aplicar la definición de terminado de docs/19.
