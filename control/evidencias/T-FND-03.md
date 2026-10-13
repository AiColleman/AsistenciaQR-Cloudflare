# Evidencia de tarea — T-FND-03

- **ID:** T-FND-03
- **Nombre:** Establecer base PostgreSQL y migraciones
- **Fase:** 1 · **Tipo:** FOUNDATION · **Estado:** DONE
- **Requisitos y casos QA:** Gate G1, RNF-01 (integridad y concurrencia), RNF-02 (seguridad por objeto), RNF-07 (mantenibilidad).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** feature/fundacion-v3.

## 1. Contexto leído y decisiones aplicadas
- Leídos: `docs/11_arquitectura_c4.md` (§6), `docs/12_modelo_de_datos_y_transacciones.md`, `docs/19_pruebas_calidad_y_aceptacion.md`, `backlog/00_fundacion.md`.
- **Decisiones aplicadas:**
  - Base de datos aislada e independiente creada: `asistencia_escolar_v3` (codificación UTF8).
  - Esquema privado de negocio: `app`. Se revocó todo privilegio a `PUBLIC`.
  - **Segregación de roles SQL:**
    - `asistencia_migrator`: Rol con permisos de DDL para crear esquemas, tablas e índices.
    - `asistencia_app`: Rol exclusivo de la aplicación para DML (`SELECT, INSERT, UPDATE, DELETE`). Configurado explícitamente con `NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`.
  - **Invariante de auditoría append-only:** Sobre `app.audit_events`, `asistencia_app` únicamente tiene permisos de `SELECT` e `INSERT`; cualquier intento de `UPDATE` o `DELETE` falla por permisos a nivel de motor PostgreSQL.
  - **Mecanismo de migraciones reproducible:** Implementado gestor transaccional en `src/server/db/migrator.ts` con registro de versiones y checksums SHA-256 en `app.schema_migrations`.
  - **Rollback operacional ensayado:** Se ejecutó rollback completo y re-aplicación limpia verificada con `npm run db:rollback 001_initial_foundation` y `npm run db:migrate`.

## 2. Comandos ejecutados y resultados
- Creación de base de datos `asistencia_escolar_v3` en PostgreSQL 18.6 nativo (`localhost:5432`).
- Ejecución de `db/init_roles.sql`: Creación de roles `asistencia_migrator` y `asistencia_app`.
- `npm run db:status`:
  - Estado inicial: `001_initial_foundation: PENDIENTE`
- `npm run db:migrate`:
  - Salida: `[Migrator] Migraciones aplicadas: 001_initial_foundation`
- `npm run db:rollback 001_initial_foundation`:
  - Salida: `[Migrator] Revertida migración: 001_initial_foundation`
- `npm run db:migrate`:
  - Salida: `[Migrator] Migraciones aplicadas: 001_initial_foundation`
- `npm run typecheck`:
  - Salida: `tsc --noEmit` completado exitosamente sin errores de tipos.
- `npm test`:
  - Salida: 2 archivos pasados, 7 tests pasados (2 de humo, 5 de integración real contra PostgreSQL 18.6 en 366 ms).

## 3. Pruebas de integración sobre PostgreSQL 18 real
Archivo: [`tests/integration/db-foundation.test.ts`](file:///c:/Users/yaran/Documents/antigravity/AsitenciaEscolar3/tests/integration/db-foundation.test.ts)
- **Test 1:** Conexión con `asistencia_app` exitosa y verificación de que `usesuper = false`. (PASS)
- **Test 2:** Intento de ejecutar DDL (`CREATE TABLE`) con `asistencia_app` genera error de permiso denegado (`permission denied for schema app`). (PASS)
- **Test 3:** Inserción, lectura y borrado DML de registros en `app.schools`, `app.accounts` y `app.account_roles` exitoso. (PASS)
- **Test 4:** Inserción en `app.audit_events` exitosa; intentos de `UPDATE` y `DELETE` bloqueados con `permission denied for table audit_events`. (PASS)
- **Test 5:** Verificación de inmutabilidad y registro de checksum SHA-256 de 64 caracteres en `app.schema_migrations`. (PASS)

## 4. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgo:** Ninguno pendiente; base PostgreSQL 18 real operativa y probada.
- **Próxima tarea elegible (orden estricto):**
  - **`T-FND-04`** — Validar contratos y adaptadores base (OpenAPI 3.1.1, esquema de eventos, tipos TypeScript y DTOs con Zod).
