# ST-12 — Control de puerta unificado (Revisión 01 · DEC-20)

- **Tarea:** `T-UX-12-D` (estado **DONE** — aprobada explícitamente por el propietario el 2026-11-24: «ya implementalo»)
- **Alcance consolidado (`DEC-20` / `ADR-17`):** unifica en una sola superficie operativa `ST-12` (contexto y cámara), `ST-13` (ficha congelada de verificación y confirmación) y `ST-14` (consulta de ingresos del día, falta de ingreso `NO_ENTRY` y excepciones posteriores al cierre).
- **Requisitos:** `RF-GAT-01` a `RF-GAT-07`, `DEC-16`, `DEC-19`, `DEC-20`
- **Modo Impeccable:** `Operate` (consola operativa de alta velocidad y alto contraste exterior para portería en celular/tablet y escritorio)
- **Archivos locales:** [`public/design/st-12/index.html`](../../public/design/st-12/index.html), [`styles.css`](../../public/design/st-12/styles.css), [`prototype.js`](../../public/design/st-12/prototype.js)
- **Servidor local:** `http://127.0.0.1:47838/design/st-12/index.html?revision=01`

## Composición y recorrido

1. **Banda superior de puesto y telemetría viva:**
   - Selectores de **Punto de ingreso**, **Turno autorizado** y **Cámara / lector**, junto a la fecha institucional, ventana horaria configurada del turno y botones **«Sin carnet»** y **«Abrir puesto y cámara»**.
   - Píldoras tabulares de **estado de red** (`En línea` vs `Sin conexión · Contingencia en papel`) y **estado de jornada** (`Jornada por abrir`, `Jornada abierta`, `Jornada cerrada`, `Día no lectivo`).

2. **Modo 1 · Escáner y confirmación en vivo (sin cambiar de pantalla por alumno):**
   - **Cámara óptica de alto contraste (`#170E11` / `#2A161D`):** pensada para lectura rápida bajo luz solar en puerta, con retícula óptica de 4 esquinas, barrido láser continuo cuando está activa (`scanning`), activación real de cámara WebRTC (`getUserMedia` local, sin transmitir video) y **bloqueo automático del lector (`locked`)** apenas entra una lectura para impedir que el siguiente estudiante pise la ficha en revisión.
   - **Mesa de verificación de identidad y confirmación (30 s TTL):** congela fotografía privada (o alerta de ausencia de foto), código institucional, grado/sección anual + turno, hora observada por el servidor, clasificación `Puntual` / `Tardanza`, barra de progreso regresiva de 30 s y botón principal de alta visibilidad **«Confirmar ingreso al colegio»**, seguido de sello de confirmación del servidor y historial inmediato de últimas llegadas del puesto.

3. **Modo 2 · Ingresos del día y excepciones:**
   - Contadores tabulares separados del aula: **Esperados**, **Ingresos puntuales**, **Tardanzas**, **Pendientes / Sin ingreso (`NO_ENTRY`)** y **Calidad de jornada**.
   - Filtros por sección, estado y código/apellidos, más modal para **Registrar excepción posterior al cierre** (conservando separadas la hora declarada de llegada y la hora de decisión administrativa).

## Variantes verificables por URL (`?estado=...`, sin barras de demo ni textos meta)

- Inicio limpio: `?revision=01`
- Visor óptico activo: `?revision=01&estado=escaneando`
- Ficha congelada puntual (30 s): `?revision=01&estado=preview`
- Ficha congelada con tardanza: `?revision=01&estado=tardanza`
- Ingreso confirmado por servidor: `?revision=01&estado=confirmado`
- Estudiante sin foto / identidad dudosa: `?revision=01&estado=identidad-dudosa`
- Carnet QR revocado o ajeno: `?revision=01&estado=qr-revocado`
- Turno equivocado: `?revision=01&estado=turno-equivocado`
- Ingreso duplicado en el turno: `?revision=01&estado=duplicado`
- Vista previa vencida (30 s): `?revision=01&estado=preview-vencido`
- Sin cámara / permiso denegado: `?revision=01&estado=sin-camara` · `?revision=01&estado=permiso-camara`
- Jornada cerrada / día no lectivo: `?revision=01&estado=jornada-cerrada` · `?revision=01&estado=no-lectivo`
- Ingresos del día y `NO_ENTRY`: `?revision=01&estado=ingresos-dia`
- Bordes de red y acceso: `?revision=01&estado=sin-conexion` · `timeout` · `servidor` · `sesion-vencida` · `sin-permiso`.

## Restricciones respetadas
- Cero textos meta o de cursor («Mueve el cursor…», «3D»), cero eyebrows/kickers sobre títulos, cero nombres inventados de menores, cero pruebas de frontend ni apertura automática de navegador.
