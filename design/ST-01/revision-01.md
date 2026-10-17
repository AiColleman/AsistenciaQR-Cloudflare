# ST-01 — Nueva propuesta de acceso institucional

**Revisión 01, pendiente de aprobación.** [Prototipo local](../../public/design/st-01/index.html): `/design/st-01/index.html` con el servidor de desarrollo. Tarea **T-UX-01-D**; no es una ruta de autenticación integrada.

## Dirección para revisar

La identidad de la landing se traslada a una composición asimétrica: fotografía institucional a sangre y formulario abierto sobre marfil. Se retiran marcos anidados, tarjetas de turnos y selector de audiencia. La fotografía existente del proyecto sustituye el fallback de aula del HTML aportado.

| Elemento | Propuesta |
|---|---|
| Composición | Panel fotográfico cercano al 38% en escritorio; área de acceso con más espacio y una sola jerarquía |
| Marca | Nombre institucional, monograma tipográfico MPB y fotografía de `public/landing/unnamed.webp`; sin crear otro escudo |
| Paleta | Marfil `#FFF7F1`, perla `#E8B49A`, tinta `#2C2320`, carmín `#7A243A` y borde `#D8B3A0` |
| Tipografía | Fraunces e Inter de la misma fuente Google usada por la landing, con fallbacks locales |
| Formulario | Correo, contraseña, mostrar/ocultar, recuperación, acción principal y enlace de primer ingreso |
| Acceso único | El perfil se determina a partir de la cuenta autenticada en la futura integración; no se concede mediante un selector previo |
| Interacción | Foco visible, errores asociados, botón estable, icono de carga de tamaño reservado y una entrada breve sin preloader |
| Móvil | Hasta 800 px se retira la fotografía; identidad compacta, nombre sin elipsis y formulario prioritario. Ajustes hasta 360 px |

La banda superior y la nota de revisión son herramientas del prototipo; no forman parte de la pantalla productiva propuesta. La entrada y las transiciones se desactivan con movimiento reducido. El diseño responsive está especificado en CSS, sin inspección visual automática.

## Estados y límites

El selector de revisión permite contenido normal, carga, credencial inválida, espera temporal, cuenta desactivada, sin conexión, servidor no disponible y sesión expirada. Credencial inválida y cuenta desactivada comparten un mensaje público genérico. La espera temporal no inventa un tiempo de desbloqueo: el servicio real deberá indicarlo.

El formulario solo comprueba campos de ejemplo; no autentica, llama APIs, almacena datos, genera cookies o anuncia éxito. Con campos válidos, se limpia la contraseña y se indica en la nota de revisión que no se enviaron datos. Los campos carecen de `name` para impedir su serialización en una navegación nativa si el controlador no estuviera disponible. Autocompletado deshabilitado únicamente en este prototipo: la integración real deberá usar los valores apropiados para gestores de contraseñas.

Recuperación y activación son referencias de navegación a ST-02; no se implementan correos, invitaciones ni otra pantalla. La integración deberá resolver respuesta real, MFA cuando corresponda y destino autorizado por cuenta. Aprobar la composición no acredita esas capacidades.

## Referencia y autorización

- Petición: «hazlo, despues se implementa con mi provación».
- Preferencia: «el frontend debe de ser brutal profesional nada generico»; se conserva el brief completo [ST-01](../../prompts/stitch/ST-01.md).
- Referencia de partida: HTML aportado `inisiode sesion.html`, previamente observado por petición explícita del propietario; no se modificó.
- Prompt de esta revisión: «Rehacer la composición de ST-01 manteniendo la identidad de la landing. Proponer fotografía institucional asimétrica, formulario abierto, acceso único y movimiento discreto. Usar solo datos ficticios; no conectar autenticación ni iniciar ST-02. Presentar antes de integrar y no hacer inspección visual automática».
- [Especificación S1–S5 y log](../../odd/tasks/inicio-sesion-v3.md). La prioridad posterior autoriza preparar ST-01-D sin inventar aprobación de ST-00.

## Aceptación pendiente

El propietario debe aprobar esta revisión antes de T-UX-01-I. Cualquier ajuste solicitado conserva este mismo ID de tarea y se registra como nueva revisión. No se certifican contraste, responsive observado ni accesibilidad integral sin las comprobaciones correspondientes; navegador y capturas requieren solicitud expresa.
