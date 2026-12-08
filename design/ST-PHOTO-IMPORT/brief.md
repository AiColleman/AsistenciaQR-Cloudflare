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

## Revision 02 — 21st references

Owner requested 21st references for buttons, tables and icons. Refined the existing Figma frames with file icons, row dividers, readable status badges, review filter chips, a ZIP upload surface and primary/secondary action hierarchy. Reused Lucide artwork from the installed project package. Views remain static and await owner approval.

References: [Data Table](https://21st.dev/@ephraimduncan/components/table-05), [Upload](https://21st.dev/@ephraimduncan/components/upload-1), and the previously fetched [File Dropzone](https://21st.dev/@joyco/components/file-dropzone). The free code-fetch quota was exhausted; only previews and previously retrieved code were used. No paid plan or external UI dependency was added.

## Revision 03 — Summary hierarchy

Refined the summary cards using the visual hierarchy of [Advanced Stats](https://21st.dev/@uilayout.contact/components/advanced-stats): a dominant institutional-wine result and a connected white panel of secondary states, editorial numerals, short explanatory text and semantic Lucide icons. Preserved displayed counts and added only percentages derived from those counts. Visual readback checked both review and progress states. No application code changed; owner approval remains pending.

Owner prototype preferences are recorded in the project's DESIGN.md so Impeccable loads them during future work.

## Integration approval

Owner authorized integration and push: "integralo, pero igual siguen siendo semasiados genericas, una vez integradoo push". The application uses a compact connected result strip rather than four separate summary cards. Upload, review, progress and retry call the real backend; the Figma views remain static editable references. No frontend tests or browser inspection were performed.
