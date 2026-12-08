# Annual roster deletion: orphan student option

Status: approved for integration by the owner. The prototype is illustrative and does not delete data.

The existing confirmation keeps its year, reason, and explicit confirmation. Add an unchecked option to remove student profiles that have no enrollment in another academic year. Selecting it refreshes the preview and displays the numbers of profiles kept and removed, QR credentials, photos, and guardian links affected. Guardian accounts, shared profiles, audits, exports, and backups remain outside the operation. Photo files in R2 are deleted asynchronously; the UI must report pending cleanup rather than promising immediate completion.

Prototype: `public/design/roster-cleanup-preview.html`. This is a local design review only; do not integrate the visible change without owner approval.

Figma review proposal: https://www.figma.com/design/bR7RTHFxh4zk4KMThumMOH/AsistenciaQR-Cloudflare-%E2%80%94-Borrar-padr%C3%B3n. The desktop and mobile views are static; the checked option illustrates the expanded state, not its default. Owner approval remains pending.

## Figma revision based on the existing dialog

Target: https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3

Working prompt: Use the existing annual roster deletion dialog as the starting point; do not design a new feature from scratch. Preserve its title, permanent-action warning, counts, reason field, year confirmation and cancel/delete actions. Propose a clearly labeled optional cleanup of student profiles without enrollment in another year, and show the affected profiles, QR credentials, photos and guardian links alongside profiles retained in another year. Explain that R2 photos are removed asynchronously and that audits and backups remain. Retain the original project's institutional styling and use fictional data only. Create an editable, reviewable prototype with the relevant option states. Do not integrate or delete data.

Status: pending direct Figma connector availability and owner review. The earlier separate static mockup is superseded as the review target.

Revisión en Figma: https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=495-122. Copia editable de la pantalla existente, con explicación de qué contiene una ficha y opción para eliminar solo fichas sin matrícula en otro año. El propietario aprobó esta revisión; es una maqueta estática.
