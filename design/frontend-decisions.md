# Decisiones frontend aprobadas

Referencia reutilizable del propietario para diseñar las próximas pantallas. La landing y ST-01 revisión 06 están aprobadas; esto no aprueba automáticamente otras superficies ni sustituye contratos o permisos.

## Identidad y composición

| Aspecto | Decisión |
|---|---|
| Base | Landing en `public/landing/index.html`; acceso en `public/design/st-01/revision-06.html`. |
| Carácter | Profesional, expresivo e institucional; evitar composiciones genéricas o paneles vacíos. |
| Color | Borgoña `#7A243A`, marfil `#FFF7F1`, durazno `#E8B49A`, tinta `#2C2320`; respetar variantes de superficie de la referencia. |
| Tipografía | Fraunces para títulos e identidad; Inter para lectura, campos y acciones. |
| Fotografía | Fachada institucional existente, tratada como fondo tenue; no sustituirla por fotografías genéricas. |
| Acceso | Izquierda con identidad/foto/carnet 3D; derecha con título con presencia, contexto útil y formulario abierto. Evitar marcos y tarjetas anidadas. |
| Contenido | Personal y familias tienen igual prioridad. Explicar acciones reales y permisos con texto útil; no inventar capacidades o promesas de seguridad. |
| Móvil | Dar prioridad al formulario, controles familiares, etiquetas legibles y acciones estables; adaptar la composición sin cambiar sus reglas. |

## Movimiento

- Entrada perceptible al cargar: una sola secuencia coordinada de aproximadamente 700 ms. En ST-01, el título se descubre con máscara y el formulario se acomoda suavemente.
- La entrada no se repite al escribir ni al mostrar mensajes. Contenido visible y utilizable si la animación no está disponible.
- El escáner del carnet barre continuamente mientras la superficie esté visible; no introducir pausas periódicas. Mantener una alternativa para movimiento reducido.
- Campos, botones y mensajes usan transiciones breves; los mensajes no desplazan las acciones principales.
- Recuperación/cambio de vista conserva continuidad; no añadir efectos constantes al formulario.
- Prohibido incluir textos meta o instrucciones de interacción del tipo «Mueve el cursor…», «Pasa el mouse…» o «carnet 3D» en ninguna pantalla o modal; la interacción responde por sí sola y toda copia visible debe ser estrictamente institucional y operativa.

## Proceso de aprobación

1. Crear una propuesta HTML directa y mostrar su revisión concreta. No correr pruebas ni builds sobre prototipos; el propietario reiteró el 2026-11-05 que las pruebas corresponden a la implementación posterior, incluidas las pruebas de interacción con DOM simulado. Primero presentar la propuesta y esperar su valoración.
2. Esperar aprobación explícita antes de integrar. Una instrucción para proponer no aprueba la implementación real.
3. Implementar con ODD tarea por tarea: evidencia, pruebas enfocadas y commit por tarea; seguridad requiere verificación independiente.
4. Abrir navegador, verificar visualmente o generar capturas solamente cuando el propietario lo solicite. La integración no autoriza una inspección visual automática.
5. Guardar decisiones duraderas aquí y en Engram; actualizar la revisión vigente y la evidencia sin borrar el historial.
6. Para revisar variantes de una misma pantalla, usar una sola maqueta con controles visibles para cambiar de estado. El propietario confirmó este método el 2026-10-20; no equivale a aprobar automáticamente la apariencia de cada estado.
7. No exigir ni dejar pendiente una comprobación manual de teclado real para cerrar pantallas integradas: el 2026-11-23 el propietario indicó explícitamente «eso de pruebas de teclado ya no debe haber para mas adelante». Mantener HTML semántico accesible sin bloquear el cierre `DONE` tras la aprobación visual del propietario.
8. No ejecutar pruebas de frontend (ni de prototipos ni de cliente/DOM en integración): el 2026-11-23 el propietario instruyó explícitamente «pruebas de frontend no se debe de correr». Las pruebas enfocadas se reservan únicamente para reglas de backend/base de datos/API cuando corresponda.
9. Cierre directo de integraciones (`-I`) y validación integral con simulación de dataset al final: el 2026-11-24 el propietario instruyó «CUANDO SE IMPLEMENTE TODO AHI RECIEN SE VERA SI AS PANTALLAS SON ADECUADAS O SI SE TIENE QUE MJORAR ... MAS ADELNATE AREMOS UNA SIMULACION DE DATASET». Una vez aprobado el diseño `-D` y superadas en `-I` las pruebas enfocadas de backend + `typecheck` + verificación independiente de seguridad (`PASS`), la tarea `-I` se cierra directamente como `DONE` (sin dejarla bloqueada en `REVIEW` con pantalla vacía). Al concluir las 6 pantallas consolidadas de Fase 1 (`DEC-20`), se ejecutará una simulación integral con dataset sintético realista para evaluar ajustes y mejoras de UX de punta a punta.

## Aprobación vigente

ST-01 revisión 06 aprobada el 2026-10-17: «okey implementalo, eso si usa odd, debes estar guardado desiciones de como me gusta el frontend para hacer el resto de pntallas mas facil».

La integración debe retirar controles de revisión y simulaciones. Un estado autenticado exige respuesta real del servidor; la aprobación visual no acredita sesión, MFA, contexto ni permisos. ST-00 y ST-02 conservan su propio estado de aceptación.

## Encabezado lateral ST-00

El propietario confirmó «entonces ya palicalo» el 2026-10-20, tras la propuesta de quitar la cápsula MPB. En ST-00 revisión 03, usar el nombre «María Parado» / «de Bellido» en dos líneas Fraunces, descriptor «Asistencia escolar» secundario y separación fina antes del menú. El pie lateral no lleva fotografía, frase ni enlace a componentes. Esta decisión es específica del marco interno; no cambia la landing ni el acceso.

## Avisos aprobados — revisión 08

Aprobación del propietario el 2026-10-20: «esta bien implemntalo». Los avisos del acceso van encima de los campos, debajo de «Iniciar sesión», con superficie teñida, icono de 24 px en soporte de 40 px y título Fraunces de 20 px (19 px móvil). Explicación Inter de 14 px y mayor contraste; carga con tratamiento neutro y entrada breve. Mantener información de cuenta y permisos gobernada por el servidor. El bloqueo solo espera el Retry-After real; una cuenta inactiva conserva el mismo error público que unas credenciales incorrectas. La aprobación de esta presentación no resuelve las dependencias de contexto/MFA.
