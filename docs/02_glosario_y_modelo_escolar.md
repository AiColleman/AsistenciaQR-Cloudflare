# 02. Glosario y modelo escolar

## 1. Vocabulario único

| Término | Definición operativa |
|---|---|
| Año escolar | Período con fechas y calendario institucional; no equivale automáticamente a enero–diciembre. |
| Nivel | Primaria o secundaria en esta entrega. |
| Turno | Mañana o tarde; sus horarios se configuran por año/nivel. |
| Grado | Grado perteneciente a un nivel. |
| Sección | Grupo académico anual de estudiantes, por ejemplo secundaria 3.º B de 2026. |
| Aula física | Espacio, por ejemplo salón 204, reutilizable por distintos grupos/turnos. |
| Matrícula | Pertenencia efectiva de un estudiante a sección y turno, con fecha de inicio/fin. |
| Jornada | Fecha escolar local en America/Lima en la que se espera asistencia. |
| Día de puerta | Control general correspondiente a fecha y turno. |
| Sesión de aula | Unidad diaria de control de una sección; contiene padrón, responsable, estado y resultados. |
| Tutor de sección | Docente designado para supervisar un grupo dentro de una vigencia. |
| Apoderado | Persona con vínculo institucional verificado con uno o varios estudiantes. |
| Responsable de sesión | Usuario autorizado que posee el control operativo de la sesión en curso. |
| Pendiente | Aún no se ha concluido el registro; no es falta. |
| Sin ingreso registrado | No se dispone de ingreso confirmado en puerta; no prueba ausencia en aula. |
| Exento | No tenía obligación de asistir en ese contexto y período, por permiso autorizado. |
| Justificado | Ausencia o tardanza con motivo aceptado; no cambia el hecho observado. |
| Discrepancia | Diferencia entre controles que requiere revisión; no acredita fuga ni mala conducta. |

## 2. Cardinalidades

Un año contiene niveles/grados/secciones. Una sección tiene un turno y puede usar distintas aulas físicas a lo largo del tiempo. Un aula física puede alojar primaria por la mañana y secundaria por la tarde. Un estudiante tiene historial de matrículas; una matrícula no se duplica por cambiar de salón. Un apoderado puede vincular varios estudiantes; un estudiante puede tener varios apoderados. Docentes y tutores tienen asignaciones con vigencia.

Base técnica: una matrícula escolar ordinaria activa por alumno y fecha; cambios de sección son efectivos al día siguiente si ya se abrió algún control de esa jornada. Una excepción retroactiva requiere reconciliación administrativa explícita; no crea dos asistencias de aula para el mismo alumno/fecha. No construir doble escolaridad sin nuevo requisito.

## 3. Calendario y población esperada

El padrón esperado se calcula con fecha local, año escolar, calendario efectivo, matrícula vigente y exenciones específicas de puerta/aula/ambos. El alcance de una exención se registra; no se transmite entre controles por inferencia.

Cada control conserva snapshot de la matrícula, sección, turno y versión de horario usados. Tras iniciar, el padrón queda fijado. Altas/correcciones tardías del padrón se hacen con una enmienda auditada, previsualización de efectos y versión nueva; no reemplazo silencioso. Los reportes históricos usan el snapshot de ese día.

Una suspensión general afecta ambos contextos porque procede del calendario institucional, no porque un control copie al otro. Al aplicarla sobre registros existentes se conservan los eventos y se excluye el día del denominador institucional con motivo visible.

## 4. Tiempo

Instantes UTC con zona (`timestamptz`); día escolar calculado en servidor con America/Lima. Fechas de matrícula y calendario son fechas locales. Guardar `recorded_at` (registro), `observed_at` (observación del servidor) y `effective_arrival_at` cuando exista una hora de llegada fundamentada. Un alumno ausente no tiene hora de llegada.

El cliente puede mostrar un contador orientativo, nunca decidir expiración o fecha escolar. Fecha futura no admite asistencia ordinaria. Carga histórica solo mediante corrección/contingencia autorizada.

## 5. Horarios reales pendientes

Configurar apertura, inicio de tardanza y cierre de puerta de cada turno; también modo y horario del aula. No presentar horas sintéticas como acuerdo escolar. Sembrar ejemplos identificados como prueba. Validar apertura < límite de puntualidad < cierre y compatibilidad con calendario; conservar versiones.
