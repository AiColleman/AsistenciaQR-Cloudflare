# Landing institucional aprobada — T-UX-00-I
Objetivo: integrar la landing aprobada en `/`, conservando su identidad y corrigiendo exclusivamente las inconsistencias de su demostración.
Rama: `feature/fundacion-v3`. Entrega: `single-pr` como unidad visual coherente; no autoriza publicar ni abrir PR. Runner: Vitest enfocado, typecheck, build y revisión local en navegador.

## Specs

- **S1:** «entonces adelnate con la implementacion de la lading». Integrar la referencia aprobada `C:/Users/yaran/Downloads/compracto/compacto.html` en la aplicación existente. Mantener composición, paleta, animaciones y carnet 3D con láser QR. Verificar `/`, recursos locales y navegación de la portada.
- **S2:** «ya no lo haremos con stich» y «este lading va ser la base para generar el retso de pantallas». Generación directa por Codex; alinear las instrucciones frontend pertinentes. Las demás pantallas requieren su propia revisión; no se implementan aquí.
- **S3:** «okey eso aplicaremos al sistem real, guardalo en engram». Aprobación visual de la referencia registrada en Engram 728; no equivale a aprobar todo ST-00 ni autenticar usuarios. Mantener T-UX-00-D en revisión para el sistema visual/navegación completos.
- **S4:** Reglas v3 preservadas: puerta/aula independientes, primaria mañana/secundaria tarde, preview y confirmación separados, sin éxito persistido ficticio. La portada usa únicamente datos demostrativos; no realiza escrituras de asistencia ni procesa credenciales. Pruebas enfocadas de estos comportamientos y comprobación visual.

## Tasks

- **T-UX-00-I / entrega landing** · S1–S4 · inline tras mapa delegado por necesidad de conocer rutas y dependencias · REVIEW · implementación de landing verificada; commit `39932e1`. El alcance completo del ID sigue pendiente de navegación autenticada, roles y estados; no se cierra con esta entrega parcial.

## Log

- **L1 — petición original:** «entonces adelnate con la implementacion de la lading».
- **L2 — dirección anterior del propietario:** «esperate antes de continuar, la documentación, baclog, phomts, todo todo qlo que tiene que ver con el frontend esta mal, y ya  ya no lo haremos con stich, este lading va ser la base para generar el retso de pantallas, solo tomaremos, me entiendes, lo haremos por aui tu generaras las pantallas»; después: «okey adelante».
- **L3 — mapa:** solo existen rutas API en src/app; no hay página raíz, layout ni login. La maqueta depende de Tailwind CDN, Three.js r128, GSAP 3.12.5, Lenis 1.1.18, Google Fonts y dos imágenes Unsplash. Conservar esos recursos de la referencia no acredita funcionamiento sin conexión ni autenticidad institucional de las fotos de referencia.
- **L4 — implementación decidida:** ruta HTML estática nativa de Next.js y recursos bajo public/landing; sin iframe ni instalación de dependencias. Mantener el bloque 3D original. Modelo de demostración aislado y comprobable para confirmación, independencia y consulta por estudiante/turno. El acceso muestra información de disponibilidad, sin campos de credenciales ni éxito inventado.
- **L5 — límites:** T-UX-00-I es el único ID activo de esta entrega. No iniciar otra pantalla. El guard histórico stitch_quality_service no tiene consumidor en estas rutas y no se usará para certificar una referencia local como si fuera MCP; su adaptación general queda fuera de esta entrega.
- **L6 — previsión:** unas 2622 líneas de referencia aprobada, más adaptación, pruebas y documentación. La unidad visual se conserva completa; el tamaño no justifica fragmentar artificialmente la portada. Sin push, PR ni despliegue. Risk: item 5 (incorporación de recursos frontend externos al proyecto); verificación independiente después de comprobaciones propias.

- **L7 — comprobaciones:** RED de ruta ausente antes de implementar; GREEN final 5/5 pruebas (43 ms, runner 1.20 s). Typecheck PASS tras archivar tipos Next obsoletos. Build aislado PASS; corrección posterior de HTML/rotulación y documentación con sintaxis y regresión enfocada PASS. Verificador independiente confirmó correcciones de S2/S4. Navegador: HTTP200, WebGL, controles independientes, preview/confirmación, secundaria/familia sincronizadas, responsive 360/390/768/1440, diálogo/teclado y consola sin errores. Evidencia completa en control/evidencias/T-UX-00-I.md.
- **L8 — límite de entorno:** validador documental completo no inició: falta PyYAML en Python del usuario y runtime incluido. JSON/IDs únicos, enlaces de entrega y diffcheck PASS. No se instalaron paquetes ni ejecutaron suites DB/globales.
- **L9 — continuación:** landing lista para revisión del propietario; navegación autenticada y variantes completas de ST-00 pendientes. RDD sigue off/global. Preview local del proyecto en 127.0.0.1:47833 para revisión; no hay despliegue.

- **L10 — commit:** `39932e1`, `feat(landing): integrate approved institutional homepage`; 62 archivos, 3382 inserciones y 569 eliminaciones (3951 líneas acumuladas, incluyendo la referencia aprobada copiada). Estrategia single-pr conservada para la unidad visual; no se creó PR. Normalización limitada a espacios finales de seis líneas vacías del HTML; no cambió lógica. Estado REVIEW para el resultado presentado y el alcance pendiente de ST-00.
