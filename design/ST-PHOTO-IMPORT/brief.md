# Bulk student photo import

Mode: Operate. Scope: the private Cloudflare demo, preserving the institutional palette and Fraunces/Inter typography.

Owner request: “okey implementalo eintegra el bakend, el prototipo me lo meustars en figam”.

Review: https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=501-132

- Upload: ZIP and optional identifier/file spreadsheet; preserve existing photos by default, replacement checkbox opt-in.
- Review: matched items, skipped existing photos, rejected/ambiguous files and missing students. Explicit confirmation applies only to ready items.
- Progress: completed, pending and failed items; retry recoverable failures only.

These are three static, editable review states, not a connected interactive flow. The Figma tool did not expose the documented interaction method on button instances. The actual application screen is pending owner approval; backend API and Worker integration are local in commit 1008b7b, with parser work in f6649e0. Migration 060 and scheduled activation remain undeployed.

Uses the existing Figma color variables, local reusable component instances and editable text. No student photos or personal data were uploaded. Visual/structural readback: three views, 87 text nodes, 19 component instances and bound token layers. No frontend tests.

21st reference consulted for upload file metadata and limits: [Joyco File Dropzone](https://21st.dev/@joyco/components/file-dropzone). Its implementation was not installed. The proposal retains the existing school design rather than its library theme.
