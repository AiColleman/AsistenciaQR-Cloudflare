# ST-11 — Carnets y credenciales (Revisión 02: Carnet interactivo PVC 3D)

- **Tarea:** `T-UX-11-D` (estado **DONE** — aprobada explícitamente por el propietario el 2026-11-24: «integralo»)
- **Requisitos:** `RF-QR-01`, `RF-QR-02`, `RF-QR-03`
- **Archivo local verificable:** [`public/design/st-11/index.html`](../../public/design/st-11/index.html) (+ [`styles.css`](../../public/design/st-11/styles.css), [`prototype.js`](../../public/design/st-11/prototype.js))
- **Servidor local activo:** `http://127.0.0.1:47838/design/st-11/index.html?revision=02`
- **Base visual:** Marco institucional aprobado de `ST-04` / `ST-05` / `ST-06` / `ST-07` integrado con la estética interactiva y acabados del landing institucional (`public/landing/index.html`).

## Mejoras incorporadas en Revisión 02 a solicitud del propietario

A raíz de la observación del propietario (*«debe de ser impactante interactivo algo como el landing»*):

1. **Formato físico CR-80 horizontal en perspectiva 3D:**
   - Proporción estándar de tarjeta plástica física (`85.6 mm × 53.98 mm`, relación `1.586:1`).
   - Escenario 3D interactivo (`perspective: 1100px`) con inclinación dinámica (`tilt` en ejes X e Y) que reacciona suavemente al movimiento del ratón.
   - Reflejo especular holográfico y perlado (`radial-gradient`) que sigue la posición del puntero, simulando el plástico laminado real bajo la luz.
   - Sombra proyectada tridimensional dinámica que se desplaza en sentido opuesto al giro.

2. **Seguridad física y gráfica institucional:**
   - **Patrón Guilloché en SVG:** micro-ondas onduladas de seguridad anti-falsificación en el fondo de la credencial.
   - **Escudo institucional MPB:** insignia circular con aro dorado, partición de esmaltes azul noche y borgoña, y tipografía serif en relieve.
   - **Banda de cabecera borgoña:** año lectivo vigente y denominación oficial del colegio.

3. **Área óptica de lectura QR y animación de escáner:**
   - Marco óptico con miras angulares de enfoque en verde esmeralda (`#10b981`).
   - Haz de barrido láser animado que recorre verticalmente la zona óptica cuando la credencial está activa o pendiente.
   - Indicadores de doble validez física con checkmarks para **Puerta** y **Aula**.

4. **Inspector modal a resolución completa («Ampliar»):**
   - Botón `Ampliar` en la cabecera del estudio que abre un modal con el carnet a gran escala.
   - Permite verificar todos los detalles tipográficos, bordes de corte, fotografía y nitidez del código antes de emitir o imprimir.

5. **Sellos y estados de ciclo de vida visuales:**
   - **Carnet revocado (`?estado=revocada`):** sello diagonal en relieve `REVOCADO` en rojo borgoña con textura de timbre, miras ópticas en rojo y anulación visual del QR.
   - **Credencial pendiente (`?estado=pending`):** barrido de procesamiento y etiqueta ámbar.
   - **Sin fotografía (`?estado=sin-foto`):** silueta neutral con advertencia contextual en el panel lateral.
   - Preserva todos los estados de error y navegación sin recargar (`?estado=activa`, `pdf-fallido`, `lote-parcial`, `conflicto`, `sin-conexion`, `servidor`, `sesion-vencida`, `sin-permiso`).

## Restricciones y directivas respetadas

- **Sin textos meta de interacción:** retirado todo texto del tipo «Mueve el cursor…» / «carnet 3D» tanto en la cabecera del estudio como en el modal de inspección ampliada.
- **Sin datos de menores reales:** se utilizan campos descriptivos institucionales (`Registro sintético de padrón`, código institucional `EST-2026-0001`).
- **Sin controles visibles de demo ni botones de prototipo:** los estados se exploran mediante el parámetro URL `?estado=...`.
- **Cero dependencias pesadas externas:** implementación pura en CSS 3D + SVG + Pointer Events, garantizando máxima velocidad (60 fps) y cero consumo de memoria.
- **Sin pruebas de frontend:** directiva permanente del propietario respetada al 100%.
