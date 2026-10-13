# Plantillas de importación

Estado: contrato de datos, no archivos con datos reales. ADMIN carga CSV UTF-8 o XLSX; no macros ni evaluación de fórmulas. El preview obliga a mapear columnas y reporta filas. Los ejemplos siguientes son ficticios.

| Tipo | Columnas obligatorias | Opcionales | Clave/validación |
|---|---|---|---|
| STUDENTS | student_code, given_names, family_names | document_type, document_number, active | student_code único por colegio. |
| ENROLLMENTS | student_code, academic_year, level, grade, section, shift, valid_from | valid_to | Resolver códigos del catálogo; vigencias sin solapamiento. |
| GUARDIANS | guardian_external_ref, guardian_name, student_code, relationship | email, phone, history_from | External ref de importación no es autenticación; vínculo pendiente de verificación. |
| ASSIGNMENTS | staff_email, academic_year, level, grade, section, purpose, valid_from | valid_to, weekdays | Cuenta existente; purpose FIRST_TEACHER/TUTOR/SUBSTITUTE; autorización ADMIN. |
| CALENDAR | from_date, to_date, scope_type, kind, reason | scope_code | scope_type SCHOOL/LEVEL/SHIFT/SECTION; feriados/suspensiones versionados. |
| PHOTOS | Archivo por student_code | — | Código exacto, formato/tamaño/bytes válidos; preview detecta huérfanos/duplicados. |

Fechas YYYY-MM-DD; horas de configuración HH:MM:SS; teléfono E.164 cuando existe. No exigir DNI a menores para formar clave. Nombres conservan acentos. No cambiar códigos existentes silenciosamente por normalización. Registrar mapa de equivalencias aprobado cuando fuente tiene otro formato.

Ejemplo CSV de estudiantes:

```csv
student_code,given_names,family_names,active
EST-0001,Estudiante Uno,Ejemplo Primaria,true
EST-0002,Estudiante Dos,Ejemplo Secundaria,true
```

Errores por fila: campo, código seguro, explicación y acción sugerida. No incluir QR/credenciales en plantilla. El informe final diferencia creado, actualizado, omitido, rechazado y conflicto desde preview. Conservar archivo temporal solo según política aprobada, luego purga autorizada.
