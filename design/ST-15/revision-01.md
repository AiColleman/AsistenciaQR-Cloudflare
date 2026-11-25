# ST-15 — Asistencia en aula unificada · Revisión 01 (`DEC-17`, `DEC-18`, `DEC-20`)

- **Tarea:** `T-UX-15-D` (Pantalla 2 de 6 consolidadas en `DEC-20` / `docs/adr/ADR-17.md`).
- **Superficies absorbidas:** `ST-15` (selección de sección y sesión diaria), `ST-16` (escaneo QR y presencia), `ST-17` (registro manual y rectificación abierta), `ST-18` (revisión previa y cierre versionado) y `ST-19` (sesión finalizada e historial). Se descartan `ST-20` y `ST-22` del alcance consolidado.
- **Prototipo local:** [public/design/st-15/index.html](../../public/design/st-15/index.html) (`http://127.0.0.1:47838/design/st-15/index.html`).
- **Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de pasar a `T-UX-15-I`).

## Reglas institucionales reflejadas

1. **Una sola lista diaria por sección anual (`DEC-17`):** sin horario de aula configurado por el administrador y con el salón físico únicamente como dato informativo.
2. **Sin tardanzas ni faltas en aula (`DEC-18`):** mientras la sesión está abierta los estados son `Registrado` y `Pendiente`; al cerrar manualmente tras el resumen previo (`close-preview`, TTL 60 s), los pendientes quedan como **«No registrado»** sin convertirse en falta.
3. **Independencia total de Puerta:** los estudiantes sin ingreso en puerta pueden registrarse normalmente en aula, y el módulo de aula puede habilitarse o desactivarse independientemente (`DEC-20`).
4. **Identidad verificada y auditoría:** el escaneo QR y el registro manual congelan la fotografía privada durante 30 s antes de confirmar; retirar un registro en sesión abierta exige motivo ≥ 10 caracteres y conserva el evento original.

## Variantes verificables por URL (`?estado=...`)

- Base (`abierta`): `index.html` — sesión `OPEN` con padrón vivo a la izquierda y visor QR + verificación fotográfica a la derecha.
- Selección / inicio (`PLANNED`): `?estado=seleccion`, `?estado=otro-responsable`, `?estado=sin-padron`, `?estado=no-lectivo`, `?estado=incompleta-historica`.
- Lectura y verificación (`ST-16`/`ST-17`): `?estado=escaneando`, `?estado=preview`, `?estado=sin-foto`, `?estado=confirmado`, `?estado=otra-seccion`, `?estado=duplicado`, `?estado=preview-vencido`.
- Cierre versionado (`ST-18`): `?estado=cierre-preview`, `?estado=cierre-bloqueado-preview`, `?estado=cierre-conflicto`.
- Sesión cerrada e historial (`ST-19`): `?estado=cerrada`.
- Interruptor institucional y estados transversales: `?estado=modulo-desactivado`, `?estado=sin-conexion`, `?estado=timeout`, `?estado=servidor`, `?estado=sesion-vencida`, `?estado=sin-permiso`.

## Comprobación estructural

- Sintaxis JS (`node --check public/design/st-15/prototype.js`): `PASS`.
- Cero textos meta («Mueve el cursor…», «3D»), cero nombres reales/inventados de menores y cero pruebas de frontend por instrucción permanente del propietario.
