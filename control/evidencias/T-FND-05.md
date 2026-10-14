# Evidencia de tarea — T-FND-05

- **ID:** T-FND-05
- **Nombre:** Crear fixtures y reloj controlado de pruebas
- **Fase:** 1 · **Tipo:** FOUNDATION · **Estado:** DONE
- **Requisitos y casos QA:** RN-06 (fecha y hora del servidor; zona horaria America/Lima), RN-16 (cero datos reales de menores en prompts, fixtures o código), RNF-01 (reproducibilidad), RNF-02 (privacidad).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/01_vision_alcance_y_decisiones.md`, `docs/02_glosario_y_modelo_escolar.md` (§4 Tiempo), `docs/08_reglas_y_casos_de_aceptacion.md` (RN-06, RN-16), `docs/19_pruebas_calidad_y_aceptacion.md` (§2 Población y carga), `backlog/00_fundacion.md`.
- **Decisiones aplicadas:**
  - **Reloj de pruebas controlado (`ControlledTestClock`):**
    - Abstracción desacoplada en `src/server/utils/clock.ts` con interfaz común `Clock`.
    - `todaySchoolDay()` calcula la fecha escolar local en `America/Lima` (GMT-5) de forma autoritativa en el servidor, garantizando que el cambio de día se rija por la medianoche local y no por el tiempo UTC desfasado.
    - Soporte determinista para `set()`, `freeze()` y `advance(ms)` para ensayar con precisión TTLs de QR (30 s), TTLs de cierre (60 s), ventanas de tolerancia de apertura y clasificaciones de tardanza.
    - Implementación de producción equivalente en `SystemClock`.
  - **Generador de dataset sintético determinista:**
    - Implementado en `src/server/fixtures/synthetic_school_dataset.ts`.
    - **Exactamente 800 estudiantes sintéticos** divididos en:
      - 24 secciones de Primaria (Turno Mañana, grados 1.° a 6.°, secciones A, B, C, D).
      - 16 secciones de Secundaria (Turno Tarde, grados 1.° a 5.°).
      - Exactamente 40 secciones en total (20 alumnos por sección).
    - **Invariante RN-16 verificado:** Cero datos reales de menores. Nombres algorítmicos (`Estudiante Sintético N`), apellidos sintéticos (`Sintético Prueba Mañana/Tarde`), y números de documento prefijados (`SYN-XXXXXX`). Cero DNIs reales de 8 dígitos.
    - **Grupos familiares y casos límite:**
      - 30 grupos familiares con 2 o más hermanos vinculados al mismo apoderado, incluyendo casos con un hermano en primaria (mañana) y otro en secundaria (tarde).
      - Estudiantes identificados para casos de exención (`isExemptCase`).
      - Estudiantes identificados para casos de traslado/cambio de sección (`isTransferredCase`).
      - Estudiantes identificados para carnet/credencial revocada (`isRevokedCredentialCase`).
      - Apoderados con vínculo revocado (`isRevokedLinkCase`).
    - **Cuentas de personal institucional:**
      - 1 Administrador general.
      - 40 Docentes tutores asignados individualmente a cada una de las 40 secciones.
      - 5 Operadores de control de puerta (cubriendo la hipótesis técnica C4).
  - **Carga reproducible en PostgreSQL (`seedFoundationData`):**
    - Siembra idempotente en las tablas actualmente migradas (`app.schools`, `app.academic_years`, `app.accounts`, `app.account_roles`, `app.scope_grants`) mediante transacciones seguras con `ON CONFLICT`.
    - No exige tablas aún pendientes (como matrículas o carnets) para completar la fundación.

## 2. Comandos ejecutados y resultados
- Ciclo TDD:
  - **Fase RED:** Creación de `tests/unit/clock-and-fixtures.test.ts` con 12 pruebas iniciales. Observado fallo limpio por ausencia de módulos de reloj y fixtures.
  - **Fase GREEN:** Implementación de `src/server/utils/clock.ts` y `src/server/fixtures/synthetic_school_dataset.ts`. Ejecución con 45/45 pruebas pasando al 100 %.
  - **Fase REFACTOR:** Chequeo estricto de tipos con `npm run typecheck` (`tsc --noEmit`), completado exitosamente con código de salida 0.

## 3. Pruebas ejecutadas y métricas del runner (Vitest)
Archivo de prueba: [`tests/unit/clock-and-fixtures.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/unit/clock-and-fixtures.test.ts)

### Métricas de pruebas:
- **Pruebas previas:** 33 pruebas pasando en 3 archivos.
- **Pruebas nuevas en esta tarea:** 12 pruebas precisas creadas y verificadas:
  - 5 pruebas de reloj controlado: instantes UTC exactos, cálculo de fecha en America/Lima, desfase horario UTC vs Lima, avance determinista para TTL de QR y compatibilidad con SystemClock.
  - 6 pruebas de datasets sintéticos: conteo exacto de 800 estudiantes, conteo exacto de 40 secciones con niveles y turnos respectivos, presencia de hermanos cruzados Primaria/Secundaria, presencia de casos límite (exentos, traslados, revocados), verificación de RN-16 (sin datos reales de menores) y cuentas de personal.
  - 1 prueba de siembra reproducible: ejecución real contra PostgreSQL 18.6 verificando inserción idempotente de escuela, año académico y más de 45 cuentas con roles.
- **Total acumulado:** **45 pruebas pasando** al 100 % en 4 archivos (tiempo de ejecución: 1.07 s).

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgos:** Ninguno. Todos los datasets son deterministas, no requieren conexión externa y protegen la privacidad de menores.
- **Siguiente tarea elegible (orden estricto):**
  - Con **T-FND-01**, **T-FND-02**, **T-FND-06**, **T-FND-03**, **T-FND-04** y **T-FND-05** cerradas, el módulo de **Fundación (00_fundacion.md)** queda 100 % completado en backend/arquitectura.
  - Siguiente módulo en el índice: **`01_identidad_y_permisos.md`**, iniciando con **`T-IAM-01` — Autenticación de personal y apoderados**.
