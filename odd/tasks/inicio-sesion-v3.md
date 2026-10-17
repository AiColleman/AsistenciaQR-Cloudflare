# Inicio de sesión — T-UX-01-D
Objetivo: preparar una nueva propuesta ST-01 para aprobación, sin integrar autenticación. Rama: `feature/fundacion-v3`.
Entrega: `single-pr` como una revisión de diseño coherente (~600 líneas propias previstas); sin push, PR ni despliegue. Runner: Vitest enfocado y revisión estructural; navegador solo a petición expresa.

## Specs

- **S1:** «hazlo, despues se implementa con mi provación». Crear la propuesta de diseño y presentarla; T-UX-01-I no está autorizado hasta aprobación explícita. La generación del prototipo no equivale a integrar login real.
- **S2:** «empecemos por inicio de sesion, que te parece este? lo ieno muy clasico» y «el frontend debe de ser brutal profesional nada generico». El propietario prioriza ST-01-D antes de resolver la propuesta ST-00; no implica aprobar ST-00. Fuente: HTML aportado `inisiode sesion.html`, brief `prompts/stitch/ST-01.md` y landing aprobada `public/landing/index.html`.
- **S3:** Dirección propuesta aceptada para elaborar: nueva composición asimétrica, fotografía institucional existente, formulario abierto sobre marfil, menos marcos y contenido secundario. Conservar paleta/tipografía de la landing, acceso único, campos familiares y controles estables. Responsive especificado hasta 360 px, con formulario prioritario en móvil.
- **S4:** «solo deves verificar visualmente ciando yo lo digo». La revisión visual anterior fue exclusiva del HTML aportado; no autoriza inspección visual automática de esta propuesta. Comprobar recursos, código e interacciones deterministas sin navegador ni capturas.
- **S5:** Prototipo de datos ficticios, sin API, almacenamiento ni éxito autenticado simulado. Variantes ST-01: carga, credencial inválida, bloqueo temporal, cuenta desactivada, red caída; además servidor no disponible y sesión expirada cuando corresponda. Mensajes públicos genéricos y recuperación visible; recuperación/activación solo referencias, no implementación de ST-02.

## Tasks

- **T-UX-01-D** · S1–S5 · REVIEW · inline, alcance entendido con referencias y requisitos disponibles; no trigger de delegación · propuesta 01 y pruebas enfocadas completas; commit `36fec26` (`feat(design): propose distinctive institutional sign-in`). Aprobación explícita pendiente; no iniciar T-UX-01-I.

## Log

- **L1 — petición, 2026-10-17:** «hazlo, despues se implementa con mi provación».
- **L2 — prioridad del propietario:** «empecemos por inicio de sesion, que te parece este? lo ieno muy clasico». Se prepara exclusivamente el diseño ST-01; ST-00 permanece REVIEW sin aceptación inventada. Esta prioridad posterior sustituye la espera anterior para proponer login, no los gates de integración.
- **L3 — referencia:** revisión visual anterior autorizada del archivo aportado detectó marcos anidados y foto local faltante, con fallback de aula. La propuesta utiliza directamente `public/landing/unnamed.webp`, ya presente y aprobada; no modifica el archivo de Downloads ni la landing.
- **L4 — límites:** estilos y controlador locales, sin librerías nuevas. Fuentes remotas existentes de la landing para conservar su tipografía; ningún servicio de autenticación conectado. Servir el prototipo como archivo de revisión no crea una ruta real de acceso. No alterar grants, sesiones, API o contratos.
- **L5 — checks previstos:** RED/GREEN de validación e interacciones demostrativas, sintaxis, IDs/recursos/enlaces y HTTP local. Sin build ni suites DB/HTTP/globales; sin inspección visual. Risk: none (propuesta aislada que no cambia acceso real).
- **L6 — comprobaciones observadas:** RED 6/6 ENOENT antes del prototipo. GREEN inicial 6/6 (28 ms; runner 875 ms), final 6/6 (34 ms; runner 896 ms) con `node node_modules/vitest/vitest.mjs run tests/unit/st01-design.test.ts`. Incluye DOM simulado, errores/foco, mostrar contraseña, carga y envío sin autenticación. Sintaxis, IDs, recursos, enlaces y diffcheck PASS. Sin inspección visual, contraste certificado ni responsive observado.
- **L7 — vista local:** primer HTTP bloqueado por permisos del socket; reintento autorizado reveló servidor detenido. Se restableció `npm run dev -- --hostname 127.0.0.1 --port 47833`. HTML/CSS/JS de la propuesta y foto aprobada responden HTTP 200. Se conserva el servidor para la revisión del propietario, sin abrir navegador.
- **L8 — continuación:** presentar `/design/st-01/index.html` y esperar aprobación o ajustes. La aprobación de la dirección autoriza elaborar esta propuesta, no su integración. Recuperación y activación siguen siendo referencias futuras ST-02. Archivos ajenos `documentacion_completa.txt` y `next-env.d.ts` preservados fuera del commit. Sin push ni PR nuevos.
- **L9 — commit de propuesta:** `36fec26`, 12 archivos, 506 inserciones y 3 eliminaciones (509 líneas propias, dentro de la previsión aproximada). Unidad de diseño single-pr; no se abrió PR. RDD permanece desactivado. Espejo de recuperación y comprobaciones estructurales conservados.
