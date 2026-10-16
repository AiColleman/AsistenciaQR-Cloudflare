# Evidencia de Implementación: T-NF-10 (RNF-10)

## Datos de la Tarea
- **ID:** T-NF-10
- **Requisito:** RNF-10 (Diseño aprobado con Stitch)
- **Bloque:** 13 — Calidad y Requisitos No Funcionales (RNF-01 a RNF-10)
- **Operaciones verificadas:** `validateSurfaceGate`, `certifyStitchQualityCatalog`
- **Contratos y DTOs:**
  - `src/server/contracts/dtos/stitch_quality.ts` (`StitchSurfaceIdSchema`, `ApprovalStatusSchema`, `MandatoryStateSchema`, `ViewportSizeSchema`, `StitchSurfaceRecordSchema`, `StitchSurfaceInput`, `StitchQualityCertificationSchema`)
  - `src/server/contracts/dtos/index.ts` (re-exportación canónica de esquemas de calidad Stitch)
- **Módulos y Entidades:**
  - `src/server/operations/stitch_quality_service.ts` (servicio de validación del gate Stitch MCP, verificación de trazabilidad brief/screenId, exigencia de aprobación expresa e invariantes anti-frontend genérico)
  - `tests/integration/stitch-design-nf-10.test.ts` (suite de verificación TDD sobre PostgreSQL 18.6 real)
  - Tablas relacionales: `app.schools`, `app.accounts`
  - Stitch MCP real: Proyecto `projects/1830632976657913360` ("Sistema de Asistencia Escolar v3"), Design System `assets_6c411b44bdbc4a50b032c4a8d882d4f0` y pantallas `259b624252d44270be6e5918ada45dda` (ST-00), `6349987db7a74e539a5ca7b5dcb4ce47` (ST-01)
  - Briefs institucionales: Catálogo completo de 35 especificaciones en `prompts/stitch/ST-00.md` a `prompts/stitch/ST-34.md`
- **Commit de código:** `c686d36`
- **Estado:** DONE
- **Fecha:** 2026-10-16
- **Entorno:** PostgreSQL 18.6 real en `127.0.0.1:5432/asistencia_escolar_v3`, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 13 (Calidad y Requisitos No Funcionales)
- **Pruebas previas del bloque:** 63 pruebas (T-NF-01 a T-NF-09)
- **Pruebas implementadas en esta tarea:** 8 pruebas (3 positivas `TC-RNF-10-P`, 5 negativas de fallo obligatorio `TC-RNF-10-N`)
- **Total acumulado del Bloque 13 al cerrar T-NF-10:** 71 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (8/8 passing en 1.37s)
- **Verificación de Tipos (`tsc --noEmit`):** 0 errores (`exit code 0`)

## Comportamiento Implementado y Certificado

1. **Trazabilidad integral de diseño Stitch (TC-RNF-10-P-01):**
   - **Criterio de aceptación positivo obligatorio:** «Evidencia conecta brief, resultado, aprobación y pantalla implementada».
   - Conexión estricta entre el brief institucional (`prompts/stitch/ST-00.md`), el identificador real de pantalla en Stitch MCP (`259b624252d44270be6e5918ada45dda`), el registro de aprobación literal del usuario y la fidelidad funcional validada.

2. **Cobertura verificada de estados y adaptabilidad multi-dispositivo (TC-RNF-10-P-02):**
   - Verificación de estados obligatorios: carga, vacío, error, permisos insuficientes, sin conexión/red interrumpida, éxito y conflicto de concurrencia (docs/15 §3).
   - Adaptabilidad formal evaluada en dimensiones de referencia: móvil 390×844, escritorio 1440×900, tablet 768 y soporte mínimo 360 px.

3. **Certificación consolidada de catálogo Stitch RNF-10 (TC-RNF-10-P-03):**
   - Emisión de reporte formal de certificación para el colegio, asegurando que todas las pantallas cuentan con origen Stitch verificado, aprobación previa y sin componentes visuales improvisados.

4. **Invariante Negativo Obligatorio: Bloqueo ante MCP ausente y rechazo de frontend genérico (TC-RNF-10-N-01):**
   - *«MCP ausente/silencio del usuario no habilita frontend genérico»* (docs/15 §1, backlog/13).
   - Si la herramienta Stitch MCP no está disponible (`mcpConnected: false`), el servicio bloquea inmediatamente el frontend lanzando [ValidationError](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/src/server/contracts/errors.ts), prohibiendo la fabricación de HTML/CSS genérico.

5. **Invariante Negativo Obligatorio: Rechazo de aprobación por silencio (TC-RNF-10-N-02):**
   - *«Silencio no es aprobación»* (docs/15 §1).
   - Estados `PENDING` o no aprobados son rechazados de forma tajante; toda superficie requiere el estado formal `APPROVED`.

6. **Invariante Negativo Obligatorio: Rechazo de superficies sin evidencia de aprobación literal (TC-RNF-10-N-03):**
   - Es obligatorio registrar la cita literal de aprobación otorgada por el usuario (ej. «Aprobado el sistema visual ST-00 en Stitch»); aprobaciones vacías o implícitas son bloqueadas (docs/15 §5).

7. **Invariante Negativo Obligatorio: Rechazo de superficies sin brief o con screenId inválido (TC-RNF-10-N-04):**
   - Se exige que `briefPath` apunte formalmente a `prompts/stitch/ST-XX.md` y que `screenId` provenga de una pantalla generada en el proyecto de Stitch.

8. **Invariante Negativo Obligatorio: Rechazo de superficies que omitan estados obligatorios (TC-RNF-10-N-05):**
   - Toda superficie debe contemplar como mínimo los estados `LOADING`, `EMPTY`, `ERROR`, `FORBIDDEN` y `OFFLINE` de acuerdo a docs/15 §3.
