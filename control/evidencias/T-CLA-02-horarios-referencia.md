# T-CLA-02 — Disponibilidad y horarios de referencia

El propietario autorizó «no tengo los datos , cnfiguralos con horario peruano , tambien configura de puerta con horarios peruanos de colegios». Seguimiento único en [T1 y T2](../../odd/tasks/horarios-referencia-puerta-aula.md). T1 se integra en `621e8b8`.

La [I.E. José Olaya Balandra, Ica](https://jobica.net/) publica Primaria por la mañana 07:45–13:00 y Secundaria por la tarde 13:00–18:30. Se usan como referencia del ensayo local, no como norma nacional ni como horario confirmado del colegio del propietario. La recepción y el margen de registro de Puerta son decisiones operativas para este ensayo.

| Nivel | Aula | Recepción de Puerta | Tardanza desde |
|---|---|---|---|
| Primaria · Mañana | 07:45–13:00 | 07:15–08:30 | 07:45 |
| Secundaria · Tarde | 13:00–18:30 | 12:30–14:00 | 13:00 |

Zona escolar comprobada `America/Lima`. Configuración desde 2026-12-03 mediante `CalendarService.preview` y `commit`, con revisión releída entre cambios. Dos ventanas de Aula nuevas y un horario de Puerta de Secundaria actualizado; Puerta de Primaria ya coincidía. Revisión final3. La lectura posterior devolvió cero cambios pendientes.

T1 reproduce en PostgreSQL aislado que, sin ventana, el tablero devolvía `canStart=true` y estado nulo. Ahora devuelve `UNCONFIGURED`, informa «Horario sin configurar» y rechaza el inicio nuevo con `AULA_WINDOW_NOT_CONFIGURED`. El inicio dentro del intervalo fija la hora de corte. Las sesiones previamente abiertas mantienen su replay y corte original. La selección de zona escolar necesaria para convertir las horas está incluida en la consulta.

Se observaron27casos existentes aprobados de inicio/registro de Aula. El nuevo caso tuvo inicialmente una entrada de prueba sin expectedVersion; corregida, pasaron el nuevo caso y la regresión histórica afectada (2/2). `npm run typecheck` pasó. Dieciocho módulos existentes de pruebas preparan ahora ventanas explícitas, con limpieza antes de borrar turnos; sus otros escenarios no se reejecutaron globalmente. Las ventanas amplias de esos fixtures son solo de pruebas y no un permiso alternativo en producción.

La sonda independiente de otro turno pasó en PostgreSQL55438 tras corregir dos errores del script generado antes de su ejecución válida. Un horario de otro turno no autorizó la sección objetivo. Tablero, rechazo de inicio y conservación idéntica de sesión, padrón y resultados quedaron comprobados. La revisión independiente aceptó el resultado y el script de configuración, después de añadir la comprobación de zona y mover las huellas de conservación después de la lectura final del tablero.

Tras aplicar, el tablero real mostró24secciones de Primaria activas con inicio permitido y16de Secundaria antes de su horario, con inicio bloqueado. Huellas de años, matrículas, QR, padrones de Puerta/Aula y resultados permanecieron idénticas. No se inició una clase ni se creó asistencia. Las propuestas confirmadas conservan su auditoría y evento interno. No se hicieron pruebas de frontend, inspección visual, suite global ni escaneo físico.

Risk: items1,3 — configuración almacenada versionada y contrato compartido de disponibilidad. Verificación independiente PASS. Revisión nativa desactivada. Continuar la simulación familiar y de Puerta con los horarios configurados.
