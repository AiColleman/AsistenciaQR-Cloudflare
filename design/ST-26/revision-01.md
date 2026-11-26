# ST-26 · Portal familiar · Revisión 01

**Tarea** `T-UX-26-D` · **Alcance** pantalla 6 de 6 de DEC-20 · **Decisión** DEC-23

## Direction contract

- **Thesis.** Un apoderado reconoce de inmediato cómo va el día de su hijo y puede regresar a cualquier fecha para entender sus registros.
- **Own world.** La identidad borgoña y marfil del colegio enmarca un calendario azul petróleo, con durazno para la fecha activa y una ficha clara junto al mes. Fraunces para la fecha y la identidad, Inter para estados, horarios y acciones.
- **Story.** Hoy muestra el estado de ambos controles. El calendario abre el día con datos de su sección histórica. Cambiar de hijo conserva la fecha. El historial relaciona fechas, estados y el detalle consultable.
- **First viewport.** Nombre y sección del estudiante, selector de hijos, mes y ficha del día. En móvil, la ficha queda inmediatamente debajo del calendario y se descubre al elegir una fecha.
- **Form.** Una sola superficie de consulta con navegación entre Hoy, Calendario, Historial y Mis datos. Indicadores con símbolos y leyenda para cada control habilitado. El resumen permite resaltar jornadas de aula pendientes.
- **Finish.** La cifra del calendario se traslada a la ficha y cada marca revela su registro. Navegar entre meses desplaza el calendario en la dirección seleccionada. Los cambios se completan en menos de medio segundo y tienen una alternativa con movimiento reducido.

## Reglas de la revisión

Usar datos sintéticos. Exponer únicamente la consulta familiar y el contacto propio. Puerta y Aula tienen estados, horas y cierres independientes. El control desactivado se oculta en todo el recorrido. Una lista inconclusa aparece pendiente. Una lista cerrada sin registro de aula se muestra como «No registrado». Las fechas de consulta pueden mostrar la sección histórica, justificación o corrección visible para la familia.

## Recorrido de revisión

En Hoy, elegir el 17 de noviembre. La cifra se desplaza de la casilla al encabezado de la ficha y cada marca llega a su fila. Lucía muestra un ingreso a las 7:42 a. m. y presencia de Aula a las 8:07 a. m., en su sección histórica 2.º A. Cambiar a Mateo conserva el día y actualiza los registros. La navegación mensual desplaza el calendario en la dirección elegida. El indicador de listas pendientes resalta fechas y filtra el historial. Las fechas del calendario se pueden recorrer con las flechas del teclado y seleccionar con Enter.

La fecha de consulta de la demostración es el 25 de noviembre de 2026. Octubre y noviembre incluyen días lectivos, días sin clases y estados de cada control con horas inventadas. En pantallas angostas la ficha queda debajo del calendario. La preferencia de movimiento reducido conserva los estados visibles y suprime las animaciones.

| Vista | Enlace local |
| --- | --- |
| Hoy de Lucía | [Abrir](http://127.0.0.1:47838/design/st-26/index.html) |
| Calendario del mes | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=calendario) |
| Detalle del 17 de noviembre | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=detalle) |
| Historial por mes | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=historial) |
| Otro hijo, Mateo | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=hermanos) |
| Listas pendientes | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=pendientes) |
| Registro corregido | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=corregido) |
| Justificación registrada | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=justificado) |
| Puerta sin ingreso y Aula con presencia | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=sin-ingreso) |
| Aula cerrada sin registro | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=no-registrado) |
| Día sin clases | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=sin-clases) |
| Datos del apoderado | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=perfil) |
| Matrícula futura | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=matricula-futura) |
| Mes sin registros | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=vacio) |
| Cargando | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=cargando) |
| Error con reintento | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=error) |
| Sin estudiantes vinculados | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=sin-vinculo) |
| Consulta restringida | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?estado=sin-permisos) |
| Colegio con solo Puerta | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?modo=solo-puerta) |
| Colegio con solo Aula | [Abrir](http://127.0.0.1:47838/design/st-26/index.html?modo=solo-aula) |

**Estado** REVIEW. Aprobación visual de la revisión pendiente. Evidencia en [T-UX-26-D](../../control/evidencias/T-UX-26-D.md).
