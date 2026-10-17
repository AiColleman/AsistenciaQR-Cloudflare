# ST-01 — Revisión 06 aprobada

El propietario aprobó [el HTML de revisión 06](../../public/design/st-01/revision-06.html) para implementar el inicio de sesión. Fecha: 2026-10-17, America/Lima. La aprobación no certifica el funcionamiento de autenticación ni cierra T-UX-01-I.

## Referencia y autorización

- SHA-256: `BA5DFFF368519EDD1ABFBA06B56628E178CBD3AA12BFD27A4F07DFFD62EA680B`.
- Aprobación explícita: «okey implementalo, eso si usa odd, debes estar guardado desiciones de como me gusta el frontend para hacer el resto de pntallas mas facil».
- [Especificación y log ODD](../../odd/tasks/inicio-sesion-v3.md), S1–S7; [decisiones reutilizables](../frontend-decisions.md).

## Composición aprobada

Izquierda borgoña con la foto institucional tenue, carnet 3D y escáner continuo. Derecha sobre marfil con «Cada día cuenta.», contexto de asistencia para personal/familias, formulario identificado, recuperación y explicación del primer ingreso. Fraunces/Inter y paleta de la landing. Entrada única perceptible al cargar, aproximadamente 700 ms.

Prompt final conservado: «Usar la landing como base. Conservar la izquierda aceptada, con foto institucional tenue y carnet 3D cuyo escáner sea continuo. Dar presencia a la derecha con Cada día cuenta., texto útil para personal y familias, formulario claro y activación explicada. Añadir una entrada coordinada visible al cargar; no repetirla al escribir. Elaborar HTML para aprobación, sin pruebas ni integración».

## Evidencia y límites

Las revisiones 02–06 se elaboraron sin tests por instrucción del propietario. La revisión 06 tuvo lectura estructural de fuente y fue evaluada por el propietario; no se ejecutó inspección visual automática, build ni pruebas de autenticación. Las pruebas antiguas de revisión 01 no certifican esta versión.

La referencia incluye estados de muestra y fragmentos ilustrativos de recuperación/activación. Al integrar, retirar simulaciones y controles de revisión, usar respuestas reales y conservar errores seguros. Estos fragmentos no aprueban ni implementan ST-02 completo. Las rutas de contexto/MFA requieren sus dependencias; nunca inventar éxito, permisos o navegación a un panel inexistente.
