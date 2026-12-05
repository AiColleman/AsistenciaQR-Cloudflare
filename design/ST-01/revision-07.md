# ST-01 — Revisión 07: estados del mismo acceso

Estado: **REVIEW**, pendiente de aprobación explícita. Fecha: 2026-10-20, America/Lima. [Abrir HTML](../../public/design/st-01/revision-07.html). Continuación de T-UX-01-I, S8 en [el registro ODD](../../odd/tasks/inicio-sesion-v3.md); no inicia otra tarea.

[Vista local de revisión](http://127.0.0.1:47834/design/st-01/revision-07.html), servida desde `public` en la sesión actual; respuesta HEAD HTTP 200. No se abrió el navegador.

## Brief autorizado

«como lo haras cada vez lo haraz 5 pantallas diferentes?» y «okey adelnate, y como sabes nada geenrico, debe ser innovador profesional,». Preparar una sola pantalla con botones visibles para revisar los cinco estados, conservando la identidad y composición de la revisión 06 aprobada. Esta autorización permite elaborar el boceto; su aprobación visual e integración siguen pendientes.

## Cómo revisar

La barra superior permanece visible y distingue esta maqueta del acceso real. Seleccionar un estado cambia el mensaje y la acción del mismo formulario; «Acceso habitual» restablece la vista inicial. «Repetir entrada» conserva la animación aprobada.

| Estado | Presentación propuesta |
|---|---|
| Datos incorrectos | Mensaje sobre el par correo/contraseña y acción «Volver a intentar», sin señalar qué credencial falló. |
| Bloqueo temporal | «Hagamos una pausa», explicación y envío deshabilitado; sin cuenta regresiva ni plazo inventado. |
| Cuenta inactiva | Solicitar ayuda a la institución y envío deshabilitado. |
| Sin conexión | Explicación de conectividad y acción «Volver a intentar». |
| Cargando | «Estamos verificando tu acceso», indicador del botón y `aria-busy`; permanece hasta elegir otro estado. |

La fotografía, la izquierda y el código del carnet/escáner se conservan. Los mensajes reservan una zona estable debajo del formulario; título, explicación e icono aportan significado además del color. Los botones de revisión indican selección mediante `aria-pressed` y mantienen navegación por teclado. No se repite la entrada al cambiar de estado.

## Evidencia y límites

Lectura estructural: seis controles (estado habitual más cinco variantes), IDs y referencias accesibles sin duplicados ni destinos ausentes, recursos locales existentes y selector plegado retirado. Comparación de fuentes: izquierda y bloque 3D iguales a la referencia. El SHA-256 de revisión 06 conserva `BA5DFFF368519EDD1ABFBA06B56628E178CBD3AA12BFD27A4F07DFFD62EA680B`.

Se ampliaron los textos nuevos de revisión y mensajes a 14 px; controles móviles a 12 px. Los rótulos secundarios de 10/11 px heredados se conservan para respetar la composición aprobada. La excepción `tiny-text` queda limitada a este archivo de maqueta en `.impeccable/config.json`; no desactiva otras reglas ni afecta al acceso real.

Avisos posteriores del hook: Fraunces, Inter y el fondo marfil ya pertenecen a la revisión 06 aprobada; se registraron excepciones de `overused-font` para ambas fuentes y `cream-palette`, limitadas a revisión 07. El aviso independiente `undersized-ui-text` permanece activo: el CSS móvil de revisión 06 ya contiene rótulos de 10 px y texto ilustrativo del carnet alternativo de 6 px. No se cambió ni se suprimió ese aviso; ampliar esos tamaños queda pendiente de decisión del propietario para no alterar silenciosamente la composición conservada.

Sin tests, builds, navegador ni capturas por instrucción del propietario. El comportamiento se revisó en la fuente; no se declara comprobación interactiva, visual o responsive. La revisión 06 y `public/login` permanecen intactos. Sin commit del boceto pendiente de aprobación, push, PR o despliegue. Recuperación, activación y MFA conservan sus dependencias ST-02.

Próximo paso: revisión explícita del propietario sobre este HTML; mantener T-UX-01-I en REVIEW hasta resolver aceptación y dependencias. Risk: none (maqueta aislada sin cambios en contratos, sesiones, permisos ni datos).
