# Padrón del año vigente y ensayo de asistencia
Branch feature/fundacion-v3 · Delivery ask-on-risk · Runner Vitest (focused backend) and typecheck
Scope existing 2027 synthetic roster, Puerta, Aula and an isolated local rehearsal

## Specs
- S1. "HAZLO, Y EXPLICAME DE BUEVO COMO FUNCIONA EL SISTEMA A DETALLE ESO DE AO ELECTIVO COMO LEE LA PUERTA Y AULA O RECONOCE ESE PADRON Y NO OTROS , Y&#x20;" Puerta and Aula resolve the school date to one academic year. Only that year's effective enrollment may populate or start operational attendance. Preserve already recorded attendance and fixed rosters.
- S2. "2. **Hacer que la copia de prueba crea que hoy es 15 de marzo de 2027.** Así usamos los 810 estudiantes que ya cargaste y los carnés que ya emitiste. QUE ES LO QUE SE VA BUSCAR CON ESTO" Prepare a local rehearsal for March 15, 2027 with the 810 imported students and existing credentials. Explain what the rehearsal proves and how the shared year rule works.

## Tasks
- T1 · S1 · inline implementation after bounded explorer mapping · RED, GREEN and independent verification complete · work-unit commit follows
- T2 · S2 · pending T1 · isolated local rehearsal and clock verification · commit pending if a source change is needed

## Log
- L1 (2026-12-02). HAZLO, Y EXPLICAME DE BUEVO COMO FUNCIONA EL SISTEMA A DETALLE ESO DE AO ELECTIVO COMO LEE LA PUERTA Y AULA O RECONOCE ESE PADRON Y NO OTROS , Y&#x20;

  2. **Hacer que la copia de prueba crea que hoy es 15 de marzo de 2027.** Así usamos los 810 estudiantes que ya cargaste y los carnés que ya emitiste. QUE ES LO QUE SE VA BUSCAR CON ESTO
- L2. Existing worktree changes take precedence. Prior read-only local checks showed that December 2 resolves 2027 with zero effective enrollments and six retained 2026 lists. March 15 resolves 2027 with 480 Primaria and 330 Secundaria. The mapping verified the need for both year-specific lookup and a guard on stale operational records. RDD is globally off. First forecast is approximately 350 authored lines across independent reviewable work units.
- L3 (2026-12-03). RED on an isolated PostgreSQL instance reproduced three failures: wrong-year Gate enrollment included, stale Gate day shown, and old Aula sections shown. Reused a single date-based year resolver. Both channels require an exact year before new attendance. Fixed rosters and recorded history remain in place. GREEN: 27/27 in gate-gat-01 and classroom-cla-02, three targeted Gate confirmation, Aula confirmation and calendar regressions passed, typecheck and scoped Git whitespace check passed.
- L4. Independent verification found a Gate lock-order inversion. A new test reproduced the PostgreSQL lock timeout. Gate now acquires the structure lock before the school row during opening, scanning and confirmation. Four focused checks and typecheck passed after correction. Independent recheck passed. Rollback boundary is the isolated operating-year code and its tests, without changes to stored attendance or schema.
