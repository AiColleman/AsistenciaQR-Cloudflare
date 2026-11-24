# ST-11 — Carnets y credenciales (Revisión 01)

- **Tarea:** `T-UX-11-D` (estado `REVIEW`, pendiente aprobación explícita del propietario)
- **Requisitos:** `RF-QR-01`, `RF-QR-02`, `RF-QR-03`
- **Archivo local verificable:** [`public/design/st-11/index.html`](../../public/design/st-11/index.html) (+ `styles.css`, `prototype.js`)
- **Base visual:** Marco institucional aprobado de `ST-04` / `ST-05` / `ST-06` / `ST-07` (paleta borgoña `#7A243A`, marfil `#FFF7F1`, durazno `#E8B49A`, tinta `#2C2320`; Fraunces + Inter; menú lateral exacto de 5 secciones con `Estudiantes` activo y pestañas internas `Listado y fichas` / `Padrón de estudiantes` / `Carnets y credenciales`).

## Composición y recorrido

1. **Encabezado y acción principal:** título `Carnets y credenciales` y botón primario **«Emitir lote por sección»** para generar el PDF consolidado de una sección (solo faltantes o reemisión completa con motivo obligatorio).
2. **Panel izquierdo (Credenciales del padrón):**
   - Filtros compactos por **Año lectivo**, **Nivel**, **Sección**, **Estado de credencial** (`Activa`, `Pendiente`, `Revocada`, `Sin emitir`) y búsqueda por código o nombre.
   - Tabla de 4 columnas: `Estudiante`, `Sección`, `Credencial` (estado + versión) y `Artefacto PDF`.
   - Bloque plegable `Lotes de impresión por sección` para descargar lotes generados sin saturar la pantalla principal.
3. **Panel derecho (Estudio de vista previa y gestión):**
   - **Carnet físico institucional** con banda borgoña/durazno, año vigente, espacio de fotografía privada (o aviso explícito `Sin fotografía`), identidad/código/sección y bloque QR opaco (aclarando que el token real se genera en servidor y nunca se expone en URLs ni logs).
   - **Ficha técnica:** estado, versión (`v1`, `v2`…), emisión confirmada, estado del PDF y motivo de revocación cuando corresponda.
   - **Acciones jerarquizadas:** acción principal contextual (`Descargar PDF` / `Emitir carnet` / `Reintentar generación PDF`) + acciones secundarias (`Reponer`, `Revocar`) con modal de confirmación antes/después y motivo auditable (>= 10 caracteres).

## Estados cubiertos (vía `?estado=...`, sin controles de demostración visibles)

- Defecto (limpio sin nombres inventados de menores ni tarjetas decorativas)
- `?estado=activa` · Credencial `ACTIVE` con PDF listo y acciones de descarga, reposición y revocación
- `?estado=pending` · Credencial `PENDING` esperando confirmación del PDF del servidor
- `?estado=pdf-fallido` · Fallo en generación de artefacto PDF con reintento seguro sin activar credencial incompleta
- `?estado=revocada` · Carnet revocado con motivo auditable y opción de emitir nueva credencial
- `?estado=sin-foto` · Advertencia clara cuando el estudiante no tiene fotografía privada cargada
- `?estado=lote-parcial` · Lote de sección con observaciones y descarga PDF en el historial de lotes
- `?estado=conflicto`, `sin-conexion`, `servidor`, `sesion-vencida`, `sin-permiso`.

## Restricciones verificadas

- Sin nombres reales ni inventados de menores.
- Sin controles visibles de demostración ni texto meta de prototipo.
- Sin pruebas de frontend ni inspección visual automática en navegador (instrucción explícita del propietario).
