# T-CLA-02 — Vista docente del turno vigente

Autorización: la selección del propietario exige solo Primaria07:45–13:00, solo Secundaria13:00–18:30, ninguna lista operativa fuera de horario y cambio automático con próxima apertura. Instrucción posterior «luego haces el frontend despues de esto». [Seguimiento único](../../odd/tasks/aula-visibilidad-turno-vigente.md).

T1 `ccfefae` proyecta ambas colecciones docentes y sus métricas usando ventanas efectivas y calendario canónico, sin horas o niveles literales en el filtro. Conserva el monitor ADMIN, las consultas históricas explícitas y los cortes fijados de sesiones propias iniciadas. Calcula próxima apertura y actualización incluso sin filas visibles, incluyendo cambios de fecha, feriados, fines de semana, excepciones de sección, versiones futuras y límites de año.

Se observaron tres casos nuevos RED antes del cambio y GREEN después (1.82s de pruebas). Cuatro regresiones enfocadas aprobaron falta de configuración, apertura, conservación al corte exacto y consulta histórica. Tipado aprobado. Sonda independiente de versión futura, medianoche y apertura exacta aprobada en PostgreSQL aislado55438, ejecutada por el orquestador sin modificar su contenido después de recuperar el archivo TEMP compartido. Sin creación de resultados.

T2 conecta los metadatos al temporizador existente con reloj del servidor, conserva limpieza y bloqueos de operación/reintento, y detiene bucles después de errores de actualización. El párrafo vacío informa la próxima apertura en Lima. Revisión independiente de fuente y tipado finales PASS. No se ejecutaron pruebas de frontend, inspección visual, suite global ni escaneos físicos por instrucción del propietario.

Lectura de la base local confirmó24secciones de Primaria, cero bloqueadas y ninguna de Secundaria en la vista docente de la mañana. Próxima apertura/actualización13:00Lima. Conteo de asistencia anterior/posterior idéntico. No se modificaron horarios ni matrículas. El rediseño por grados y secciones permanece para la siguiente fase.

Risk: item3 — proyección compartida y metadatos de actualización. Verificación independiente PASS. Revisión nativa desactivada.
