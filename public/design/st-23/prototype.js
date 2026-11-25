"use strict";

const SAMPLE_DATE = "2026-11-25";
const PREVIOUS_DATE = "2026-11-24";
const SIMULATED_BATCH_SIZE = 5;
const levels = {
  Primaria: { shift: "Mañana", sampleMinute: 474, closesAt: "08:20" },
  Secundaria: { shift: "Tarde", sampleMinute: 852, closesAt: "14:35" },
};
const controlModes = { ambos: ["puerta", "aula"], "solo-puerta": ["puerta"], "solo-aula": ["aula"] };
const stateControls = {
  "pendientes-puerta": "puerta", anterior: "puerta", incidencia: "puerta", "error-puerta": "puerta",
  sesion: "aula", correccion: "aula", justificacion: "aula",
};
const sections = [
  { id: "p2a", name: "2.º A", level: "Primaria", shift: "Mañana", roster: 28, entries: 27, lastEntry: "07:52", incident: true,
    session: "closed", registered: 26, owner: "Docencia de 2.º A", started: "08:06", closed: "09:12" },
  { id: "p2b", name: "2.º B", level: "Primaria", shift: "Mañana", roster: 26, entries: 24, lastEntry: "07:53",
    session: "open", registered: 18, owner: "Docencia de 2.º B", started: "08:11" },
  { id: "p3a", name: "3.º A", level: "Primaria", shift: "Mañana", roster: 25, entries: 22, lastEntry: "07:48",
    session: "pending", owner: "Docencia de 3.º A" },
  { id: "p4b", name: "4.º B", level: "Primaria", shift: "Mañana", roster: 24, entries: 23, lastEntry: "07:50",
    session: "closed", registered: 23, owner: "Docencia de 4.º B", started: "08:12", closed: "09:03" },
  { id: "s1a", name: "1.º A", level: "Secundaria", shift: "Tarde", roster: 30, entries: 29, lastEntry: "14:11",
    session: "open", registered: 21, owner: "Docencia de 1.º A", started: "14:05" },
  { id: "s2a", name: "2.º A", level: "Secundaria", shift: "Tarde", roster: 29, entries: 15, lastEntry: "14:09",
    session: "pending", owner: "Docencia de 2.º A" },
  { id: "s3b", name: "3.º B", level: "Secundaria", shift: "Tarde", roster: 27, entries: 25, lastEntry: "14:03",
    session: "closed", qualityReview: true, registered: 24, owner: "Docencia de 3.º B", started: "13:18", closed: "14:02" },
];

const registerByDate = new Map([
  [SAMPLE_DATE, sections],
  [PREVIOUS_DATE, [
    { ...sections[1], entries: 25, lastEntry: "08:01", registered: 23, started: "08:09" },
    { ...sections[3], entries: 0, lastEntry: null, session: "pending", registered: null, started: null, closed: null },
  ]],
]);

const requests = {
  correccion: {
    title: "Corrección de asistencia",
    summary: "2.º A · Primaria · Estudiante 0231",
    section: "p2a",
    current: "No registrado",
    proposed: "Registrado",
    student: "Estudiante 0231 · EST-2026-0231",
    requester: "Docencia de 2.º A",
    reason: "El estudiante estuvo en clase. El registro manual quedó pendiente antes del cierre.",
    evidence: "Nota de aula de ejemplo",
    evidenceExcerpt: "La nota de aula confirma que el estudiante estuvo presente durante la primera actividad.",
  },
  justificacion: {
    title: "Justificación familiar",
    summary: "4.º B · Primaria · Estudiante 0412",
    section: "p4b",
    current: "No registrado",
    proposed: "Justificación aceptada",
    student: "Estudiante 0412 · EST-2026-0412",
    requester: "Apoderado vinculado de ejemplo",
    reason: "La familia comunicó una cita médica durante el turno de la mañana.",
    evidence: "Constancia de cita de ejemplo",
    evidenceExcerpt: "La constancia de ejemplo confirma una cita por la mañana del 25 de noviembre.",
  },
};

const attention = [
  { id: "sesion", section: "p2b", date: PREVIOUS_DATE, title: "Sesión del 24 nov. sigue abierta",
    subtitle: "2.º B · Primaria · 23 de 26 registrados", action: "Revisar sesión" },
  { id: "correccion", section: requests.correccion.section, date: SAMPLE_DATE, title: "Corrección por revisar",
    subtitle: requests.correccion.summary, action: "Revisar corrección" },
  { id: "justificacion", section: requests.justificacion.section, date: SAMPLE_DATE, title: "Justificación por revisar",
    subtitle: requests.justificacion.summary, action: "Revisar justificación" },
];

const byId = (id) => document.getElementById(id);
const reviewSelect = byId("review-state");
const modeSelect = byId("review-mode");
const detail = byId("detail");
const detailContent = byId("detail-content");
const dateFilter = byId("filter-date");
const levelFilter = byId("filter-level");
const sectionFilter = byId("filter-section");
const pendingFilter = byId("filter-pending");
const dateFormatter = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "UTC" });
const shortDateFormatter = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });
const sessionLabels = { closed: "Cerrada", open: "En curso", pending: "Sin iniciar" };
const decisions = new Map();
const demoEvents = [];
let reviewState = "normal";
let controlMode = "ambos";
let activeControl = "puerta";
let gateUnavailable = false;
let simulationTimer;
let simulationRemaining = 0;
let dialogTrigger;
let feedbackTimer;

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
}

function dateText(date, formatter = dateFormatter) {
  const [year, month, day] = date.split("-").map(Number);
  const instant = new Date(0);
  instant.setUTCFullYear(year, month - 1, day);
  return Number.isNaN(instant.getTime()) ? date : formatter.format(instant);
}

function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function selectMatches(row) {
  return row.level === levelFilter.value
    && (!sectionFilter.value || row.id === sectionFilter.value);
}

function matchingSections(date) {
  return (registerByDate.get(date) || []).filter(selectMatches);
}

function activeAttention(date) {
  return attention.filter((item) => !decisions.has(item.id)
    && (item.date === date || (item.id === "sesion" && date === SAMPLE_DATE)));
}

function needsAttention(row, date) {
  if (activeControl === "puerta") return gateFailed(row, date) || row.incident || gateEntries(row, date) < row.roster;
  return row.session !== "closed" || row.qualityReview
    || activeAttention(date).some((item) => item.section === row.id);
}

function registeredCount(row, date) {
  if (row.id === requests.correccion.section && date === SAMPLE_DATE && decisions.get("correccion")?.action === "approve") {
    return row.registered + 1;
  }
  return row.registered;
}

function gateFailed(row, date) {
  return gateUnavailable && date === SAMPLE_DATE && row.id === "p4b";
}

function gateEntries(row, date) {
  return row.entries + (date === SAMPLE_DATE ? demoEvents.filter((event) => event.row.id === row.id).length : 0);
}

function gateStudent(ordinal) {
  return `Estudiante ${String(ordinal).padStart(3, "0")}`;
}

function gateTime(minutes) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  return `${hour}:${String(minutes % 60).padStart(2, "0")}`;
}

function fillSectionOptions() {
  const selected = sectionFilter.value;
  sectionFilter.replaceChildren(new Option("Todas", ""));
  for (const row of registerByDate.get(dateFilter.value) || sections) {
    if (row.level === levelFilter.value) sectionFilter.add(new Option(row.name, row.id));
  }
  if ([...sectionFilter.options].some((option) => option.value === selected)) sectionFilter.value = selected;
}

function statePill(label, kind) {
  return `<span class="state-pill" data-kind="${kind}">${label}</span>`;
}

function actionButton(className, action, label, iconName = "chevron") {
  return `<button class="${className}" type="button" data-action="${action}">${label}${icon(iconName)}</button>`;
}

function sessionCount(row, date) {
  const registered = registeredCount(row, date);
  if (row.qualityReview) return "Reconciliación pendiente";
  if (row.session === "closed") return `${registered} registrados · ${row.roster - registered} no registrados`;
  if (row.session === "open") return `${registered} de ${row.roster} registrados`;
  return "Pendiente de inicio";
}

function aulaCell(row, date) {
  const progress = row.session === "open"
    ? `<progress class="attendance-progress" value="${registeredCount(row, date)}" max="${row.roster}" aria-label="Registros de Aula de ${row.name}"></progress>`
    : "";
  return `${sessionStatus(row)}
    <span class="cell-caption tabular">${sessionCount(row, date)}</span>${progress}`;
}

function sessionStatus(row) {
  return `<span class="session-states">${statePill(sessionLabels[row.session], row.session)}
    ${row.qualityReview ? statePill("En revisión", "open") : ""}</span>`;
}

function gateRow(row, date) {
  const failed = gateFailed(row, date);
  const entries = gateEntries(row, date);
  const pending = row.roster - entries;
  const latestDemo = date === SAMPLE_DATE ? demoEvents.findLast((event) => event.row === row) : undefined;
  const lastEntry = latestDemo?.time || row.lastEntry;
  const pendingLabel = date === SAMPLE_DATE ? "Por ingresar" : "Sin ingreso registrado";
  const actions = failed
    ? actionButton("row-action", "retry-gate", "Reintentar Puerta", "refresh")
    : (pending ? actionButton("row-action", `pending/${row.id}`, date === SAMPLE_DATE ? "Ver pendientes" : "Ver sin ingreso") : "")
      + (row.incident ? actionButton("row-action", "incidencia", "1 incidencia") : "");
  return `<td role="cell"><span class="mobile-label" aria-hidden="true">Esperados</span><span class="cell-primary tabular">${row.roster}</span></td>
    <td role="cell"><span class="mobile-label" aria-hidden="true">Ingresos</span><span class="cell-primary tabular">${failed ? "—" : entries}</span>
      ${!failed && lastEntry ? `<span class="cell-caption tabular">Último ingreso ${lastEntry}</span>` : ""}</td>
    <td role="cell"><span class="mobile-label" aria-hidden="true">${pendingLabel}</span>
      ${failed ? statePill("Consulta no disponible", "unavailable") : `<span class="cell-primary tabular">${pending}</span>`}</td>
    <td role="cell" class="section-action"><div class="section-actions">${actions}</div></td>`;
}

function sectionTable(rows, date) {
  const gate = activeControl === "puerta";
  const columns = gate
    ? ["Sección", "Esperados", "Ingresos", date === SAMPLE_DATE ? "Por ingresar" : "Sin ingreso registrado", "Acción"]
    : ["Sección", "Lista de Aula", "Acción"];
  const tableRows = rows.map((row) => `<tr role="row">
    <th scope="row" role="rowheader"><span class="section-name">${row.name}</span>
      ${gate ? "" : `<span class="cell-caption">${row.roster} estudiantes</span>`}</th>
    ${gate ? gateRow(row, date) : `<td role="cell">${aulaCell(row, date)}</td>
      <td role="cell" class="section-action">${actionButton("row-action", `session/${row.id}`, row.session === "pending" ? "Ver sección" : "Ver sesión")}</td>`}
  </tr>`).join("");
  return `<div class="table-surface"><table class="sections-table" data-channel="${activeControl}" role="table" aria-labelledby="sections-title">
    <thead role="rowgroup"><tr role="row">${columns.map((label) => `<th scope="col" role="columnheader">${label}</th>`).join("")}</tr></thead>
    <tbody role="rowgroup">${tableRows}</tbody>
  </table></div>`;
}

function gateSummary(rows, date) {
  const expected = rows.reduce((total, row) => total + row.roster, 0);
  if (rows.some((row) => gateFailed(row, date))) {
    return `<p class="gate-summary-note"><strong>${expected} esperados.</strong> Reintenta Puerta de 4.º B para ver el total confirmado y los pendientes.</p>`;
  }
  const entries = rows.reduce((total, row) => total + gateEntries(row, date), 0);
  const pendingLabel = date === SAMPLE_DATE ? "Por ingresar" : "Sin ingreso registrado";
  return `<div class="gate-figures">
    <div><strong>${entries}</strong><span>Ingresos confirmados</span></div>
    <div><strong>${expected - entries}</strong><span>${pendingLabel}</span></div>
  </div>
  <progress class="gate-meter" value="${entries}" max="${expected}" aria-label="Ingresos confirmados de ${expected} esperados"></progress>
  <p class="gate-progress-caption"><span>${expected} estudiantes esperados</span><span>${Math.round(100 * entries / expected)} % registrado</span></p>`;
}

function recentGateEntries(rows, date) {
  const visible = rows.filter((row) => !gateFailed(row, date));
  const recent = visible.filter((row) => row.lastEntry).map((row) => ({ row, ordinal: row.entries, time: row.lastEntry }));
  if (date === SAMPLE_DATE) recent.push(...demoEvents.filter((event) => visible.includes(event.row)));
  recent.sort((first, second) => second.time.localeCompare(first.time));
  return recent.length ? `<ul class="gate-log">${recent.slice(0, 4).map(({ row, ordinal, time }) => `<li>
    <time class="tabular">${time}</time><div><strong>${gateStudent(ordinal)}</strong><span>${row.name} · Ingreso confirmado</span></div>
  </li>`).join("")}</ul>` : '<p class="gate-summary-note">Todavía no hay ingresos confirmados en esta selección.</p>';
}

function availableDemoSections() {
  return matchingSections(SAMPLE_DATE).filter((row) => !gateFailed(row, SAMPLE_DATE) && gateEntries(row, SAMPLE_DATE) < row.roster);
}

function emptySections() {
  return `<div class="supervision-empty">
    <h3>Sin resultados</h3>
    <p>No hay secciones para la fecha y los filtros seleccionados.</p>
    <button class="button button-secondary" type="button" data-action="reset">Volver a la vista principal</button>
  </div>`;
}

function renderBoard() {
  const date = dateFilter.value;
  const longDate = dateText(date);
  const restricted = reviewState === "sin-permisos";
  const loading = reviewState === "cargando";
  const gate = activeControl === "puerta";
  const level = levels[levelFilter.value];
  const controls = controlModes[controlMode];
  byId("day-caption").textContent = restricted ? "" : `${longDate[0].toUpperCase() + longDate.slice(1)} · Turno ${level.shift.toLowerCase()}`;
  byId("account").hidden = restricted;
  byId("board").hidden = restricted;
  byId("gate-workspace-link").hidden = !controls.includes("puerta");
  byId("classroom-workspace-link").hidden = !controls.includes("aula");
  byId("channel-tabs").hidden = controls.length < 2;
  byId("show-gate").setAttribute("aria-pressed", String(gate));
  byId("show-classroom").setAttribute("aria-pressed", String(!gate));
  byId("heading-actions").hidden = restricted;
  byId("forbidden").hidden = !restricted;
  byId("export-button").disabled = loading;
  byId("sample-day").disabled = date === SAMPLE_DATE;
  byId("sections-panel").setAttribute("aria-busy", String(loading));
  if (restricted) return;

  const scope = matchingSections(date);
  const rows = pendingFilter.checked ? scope.filter((row) => needsAttention(row, date)) : scope;
  const showOverview = !loading && scope.length > 0;
  byId("gate-overview").hidden = !gate || !showOverview;
  byId("classroom-overview").hidden = gate || !showOverview;
  if (showOverview && gate) {
    byId("gate-schedule").textContent = date === SAMPLE_DATE ? `Ingreso abierto hasta las ${level.closesAt}` : "Turno cerrado";
    byId("gate-progress-content").innerHTML = gateSummary(scope, date);
    byId("gate-activity-content").innerHTML = recentGateEntries(scope, date);
    byId("gate-demo").hidden = date !== SAMPLE_DATE;
    byId("gate-demo").disabled = availableDemoSections().length === 0;
    byId("gate-demo").textContent = simulationTimer ? "Pausar simulación" : "Simular ingresos";
    byId("gate-demo-status").hidden = date !== SAMPLE_DATE;
  }
  if (showOverview && !gate) {
    const counts = [
      ["Cerradas", scope.filter((row) => row.session === "closed" && !row.qualityReview).length],
      ["En curso", scope.filter((row) => row.session === "open").length],
      ["Sin iniciar", scope.filter((row) => row.session === "pending").length],
      ["En revisión", scope.filter((row) => row.qualityReview).length],
    ];
    byId("classroom-overview").innerHTML = counts.map(([label, value]) => `<p><strong>${value}</strong> ${label}</p>`).join("");
  }

  const cases = loading || gate ? [] : activeAttention(date).filter((item) => selectMatches(sections.find((row) => row.id === item.section)));
  byId("attention-panel").hidden = cases.length === 0;
  byId("attention-count").textContent = countLabel(cases.length, "caso abierto", "casos abiertos");
  byId("attention-items").innerHTML = cases.map((item) => `<li>
    <div><strong>${item.title}</strong><p>${item.subtitle}</p></div>
    ${actionButton("attention-link", item.id, item.action)}
  </li>`).join("");

  const notice = byId("gate-notice");
  notice.hidden = loading || !gate || !rows.some((row) => gateFailed(row, date));
  notice.innerHTML = notice.hidden ? "" : `${icon("alert")}<span><strong>Puerta de 4.º B no disponible.</strong> Reintenta la consulta desde su fila.</span>`;

  const update = byId("updated-at");
  update.hidden = loading || rows.length === 0;
  const gateUpdate = demoEvents.findLast((event) => event.row.level === levelFilter.value)?.time || gateTime(level.sampleMinute);
  const updatedAt = date === PREVIOUS_DATE ? "08:27" : gate ? gateUpdate : "14:12";
  update.querySelector("span").textContent = `Consulta de ejemplo a las ${updatedAt}`;
  byId("sections-title").textContent = gate ? "Ingresos por sección" : "Listas de Aula por sección";
  byId("sections-count").textContent = loading ? "" : countLabel(rows.length, "sección visible", "secciones visibles");

  if (loading) {
    byId("sections-content").innerHTML = `<div class="supervision-empty" role="status">
      <p>Consultando registros de ${gate ? "Puerta" : "Aula"}.</p>
      <div class="loading-lines" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>`;
    return;
  }
  byId("sections-content").innerHTML = rows.length ? sectionTable(rows, date) : emptySections();
}

function showFeedback(message) {
  const feedback = byId("feedback");
  window.clearTimeout(feedbackTimer);
  feedback.hidden = false;
  feedback.textContent = message;
  feedbackTimer = window.setTimeout(() => { feedback.hidden = true; }, 5200);
}

function openDetail(title, subtitle, content, trigger) {
  stopSimulation();
  byId("detail-title").textContent = title;
  byId("detail-subtitle").textContent = subtitle;
  detailContent.innerHTML = content;
  dialogTrigger = trigger;
  detail.showModal();
  detail.scrollTop = 0;
}

function facts(items) {
  return `<dl class="detail-facts">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function sectionSubtitle(row, date) {
  return `${row.name} · ${row.level} · ${row.shift} · ${dateText(date, shortDateFormatter)}`;
}

function openSession(id, date, trigger) {
  const row = (registerByDate.get(date) || []).find((item) => item.id === id);
  if (!row) return;
  const ownerLabel = row.session === "pending" ? "Responsable previsto" : "Responsable de sesión";
  const sessionFacts = [[ownerLabel, row.owner], ["Inicio de sesión", row.started || "Pendiente"]];
  if (row.closed) sessionFacts.push(["Cierre", row.closed]);
  openDetail("Sesión de Aula", sectionSubtitle(row, date), `
    ${sessionStatus(row)}
    ${facts(sessionFacts)}
    <h3>Cobertura de la lista</h3>
    <p>${sessionCount(row, date)}.</p>
    ${row.session === "open" ? '<p class="support-copy">El conteo se actualiza conforme se completa la sesión.</p>' : ""}
    <div class="dialog-buttons">
      <a class="button button-secondary" href="../st-15/index.html">Ir a Monitor de aulas ${icon("arrow")}</a>
    </div>`, trigger);
}

function openPending(id, date, trigger) {
  const row = matchingSections(date).find((section) => section.id === id);
  if (!row || gateFailed(row, date)) return;
  const entries = gateEntries(row, date);
  const pending = row.roster - entries;
  const title = date === SAMPLE_DATE ? "Estudiantes por ingresar" : "Estudiantes sin ingreso registrado";
  const roster = Array.from({ length: pending }, (_, index) => {
    const ordinal = entries + index + 1;
    const code = `${row.id.toUpperCase()}-${String(ordinal).padStart(3, "0")}`;
    return `<li><strong>${gateStudent(ordinal)}</strong><span>${code}</span></li>`;
  }).join("");
  openDetail(title, sectionSubtitle(row, date), `
    ${facts([["Estudiantes esperados", row.roster], ["Ingresos confirmados", entries], ["Sin ingreso registrado", pending]])}
    <h3>Estudiantes de la sección</h3>
    <ul class="pending-students">${roster}</ul>
  `, trigger);
}

function openIncident(trigger) {
  const row = sections[0];
  openDetail("Incidencia de Puerta", sectionSubtitle(row, SAMPLE_DATE), `
    ${statePill("Revisión requerida", "open")}
    <h3>Lectura duplicada</h3>
    <p>El mismo carnet volvió a leerse después de un ingreso confirmado. Puerta conserva un solo ingreso.</p>
    ${facts([["Estudiante", "Estudiante 0211 · EST-2026-0211"], ["Ingreso confirmado", "07:42 · Puerta principal"], ["Segunda lectura", "07:45 · Puerta principal"], ["Responsable", "Control de puerta"]])}
    <div class="dialog-buttons"><a class="button button-secondary" href="../st-12/index.html">Ir a Control de puerta ${icon("arrow")}</a></div>
  `, trigger);
}

function openRequest(id, trigger) {
  const request = requests[id];
  const row = sections.find((section) => section.id === request.section);
  const isCorrection = id === "correccion";
  const existing = decisions.get(id);
  const transition = isCorrection
    ? `<h3>Cambio solicitado</h3><dl class="comparison"><div><dt>Registro actual</dt><dd>${request.current}</dd></div>
      ${icon("arrow")}<div><dt>Registro propuesto</dt><dd>${request.proposed}</dd></div></dl>`
    : `<div class="dialog-callout"><p><strong>Registro de Aula</strong> · ${request.current}</p>
       <p>Al aprobar la justificación, Aula conserva este registro.</p></div>`;
  const currentDecision = existing?.action === "approve" ? "Solicitud aprobada" : "Solicitud rechazada";

  openDetail(request.title, sectionSubtitle(row, SAMPLE_DATE), `
    ${facts([["Estudiante", request.student], ["Canal", "Aula"], ["Solicitó", request.requester]])}
    ${transition}
    <h3>Motivo de la solicitud</h3><p>${request.reason}</p>
    <details class="attachment"><summary>${request.evidence}</summary><p>${request.evidenceExcerpt}</p></details>
    <hr>
    ${existing ? `<div class="dialog-callout"><p><strong>${currentDecision}</strong></p><p id="saved-reason"></p></div>` : `
      <form id="request-decision">
        <label for="decision-reason">Motivo de la decisión
          <textarea id="decision-reason" name="reason" required maxlength="240" placeholder="Deja constancia del motivo"></textarea>
        </label>
        <div class="dialog-buttons">
          <button class="button button-secondary" type="submit" value="reject">Rechazar</button>
          <button class="button button-primary" type="submit" value="approve">Aprobar</button>
        </div>
        <div class="dialog-callout" id="confirm-decision" hidden>
          <p id="decision-copy" aria-live="polite"></p>
          <p class="support-copy" id="confirm-reason"></p>
          <div class="dialog-buttons">
            <button class="button button-secondary" type="button" id="edit-decision">Editar motivo</button>
            <button class="button button-primary" type="button" id="commit-decision">Confirmar decisión</button>
          </div>
        </div>
      </form>`}
  `, trigger);
  if (existing) {
    byId("saved-reason").textContent = existing.reason;
    return;
  }

  const form = byId("request-decision");
  const reason = byId("decision-reason");
  const confirmation = byId("confirm-decision");
  let action;
  const commit = byId("commit-decision");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!reason.value.trim()) {
      reason.setCustomValidity("Escribe el motivo de la decisión.");
      reason.reportValidity();
      return;
    }
    action = event.submitter?.value || "approve";
    confirmation.hidden = false;
    byId("decision-copy").textContent = action === "approve"
      ? "Vas a aprobar esta solicitud en los datos de ejemplo."
      : "Vas a rechazar esta solicitud en los datos de ejemplo.";
    byId("confirm-reason").textContent = reason.value.trim();
    commit.focus();
  });
  reason.addEventListener("input", () => {
    reason.setCustomValidity("");
    confirmation.hidden = true;
    action = undefined;
  });
  byId("edit-decision").addEventListener("click", () => {
    confirmation.hidden = true;
    action = undefined;
    reason.focus();
  });
  commit.addEventListener("click", () => {
    if (!action) return;
    decisions.set(id, { action, reason: reason.value.trim() });
    detail.close();
    renderBoard();
    byId("sections-title").focus();
    showFeedback(action === "approve" ? "Solicitud de ejemplo aprobada." : "Solicitud de ejemplo rechazada.");
  });
}

function openReport(trigger) {
  const date = dateFilter.value;
  const channel = activeControl === "puerta" ? "Puerta" : "Aula";
  openDetail("Exportar reporte", "Vista previa de los datos de ejemplo", `
    <form id="report-form">
      <div class="report-fields">
        <label for="report-from">Desde <input type="date" id="report-from" value="${date}" required></label>
        <label for="report-to">Hasta <input type="date" id="report-to" value="${date}" required></label>
      </div>
      <fieldset class="option-choices">
        <legend>Formato</legend>
        <div class="choice-row">
          <label><input type="radio" name="format" value="CSV" checked> CSV</label>
          <label><input type="radio" name="format" value="PDF"> PDF</label>
        </div>
      </fieldset>
      <div class="report-preview"><h3>Alcance del reporte</h3><div id="report-summary" aria-live="polite"></div></div>
      <div class="dialog-buttons">
        <button class="button button-secondary" type="button" data-close>Cancelar</button>
        <button class="button button-primary" id="simulate-export" type="submit">${icon("download")}Simular exportación</button>
      </div>
      <p class="report-message" id="report-message" role="status" hidden></p>
    </form>
  `, trigger);

  const form = byId("report-form");
  const from = byId("report-from");
  const to = byId("report-to");
  const summary = byId("report-summary");
  const message = byId("report-message");

  function updatePreview() {
    const validRange = from.valueAsNumber <= to.valueAsNumber;
    to.setCustomValidity(from.value && to.value && !validRange ? "La fecha final debe ser igual o posterior a la inicial." : "");
    const selectedLabel = sectionFilter.value ? sectionFilter.selectedOptions[0].text : "Todas";
    const rows = [...registerByDate.entries()].flatMap(([reportDate, sectionsOnDate]) =>
      validRange && from.valueAsNumber <= Date.parse(reportDate) && Date.parse(reportDate) <= to.valueAsNumber
        ? sectionsOnDate.filter((row) => selectMatches(row) && (!pendingFilter.checked || needsAttention(row, reportDate)))
            .map((row) => ({ row, reportDate }))
        : []);
    const incomplete = channel === "Puerta" && rows.some(({ row, reportDate }) => gateFailed(row, reportDate));
    const scope = [
      ["Nivel", levelFilter.value],
      ["Turno", levels[levelFilter.value].shift],
      ["Sección", selectedLabel],
      ["Control", channel],
      ["Secciones por día", validRange ? String(rows.length) : "Selecciona fechas válidas"],
    ];
    if (pendingFilter.checked) scope.push(["Filtro", "Solo secciones pendientes"]);
    summary.innerHTML = facts(scope) + (incomplete
      ? '<p class="report-message">Reintenta la consulta de Puerta de 4.º B antes de exportar esta selección.</p>'
      : "");
    byId("simulate-export").disabled = !validRange || rows.length === 0 || incomplete;
    message.hidden = true;
  }

  form.addEventListener("input", updatePreview);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const format = new FormData(form).get("format");
    message.textContent = `Vista previa ${format} confirmada. En esta revisión se simula la exportación.`;
    message.hidden = false;
  });
  updatePreview();
}

function updateAddress() {
  const address = new URL(window.location.href);
  const parameters = {
    modo: controlMode === "ambos" ? "" : controlMode,
    vista: activeControl === controlModes[controlMode][0] ? "" : activeControl,
    nivel: levelFilter.value === "Secundaria" ? "secundaria" : "",
    estado: reviewState === "normal" ? "" : reviewState,
  };
  for (const [name, value] of Object.entries(parameters)) {
    if (value) address.searchParams.set(name, value);
    else address.searchParams.delete(name);
  }
  history.replaceState(null, "", address);
}

function configureControls(mode, preferredControl) {
  controlMode = Object.hasOwn(controlModes, mode) ? mode : "ambos";
  const controls = controlModes[controlMode];
  activeControl = controls.includes(preferredControl) ? preferredControl : controls[0];
  modeSelect.value = controlMode;
  for (const option of reviewSelect.options) {
    const control = stateControls[option.value];
    option.disabled = Boolean(control && !controls.includes(control));
  }
}

function showControl(control) {
  if (activeControl === control || !controlModes[controlMode].includes(control)) return;
  stopSimulation();
  activeControl = control;
  if (stateControls[reviewState] && stateControls[reviewState] !== control) {
    reviewState = "normal";
    reviewSelect.value = reviewState;
  }
  renderBoard();
  updateAddress();
}

function setReviewState(state, updateUrl = true) {
  stopSimulation();
  reviewState = [...reviewSelect.options].some((option) => option.value === state && !option.disabled) ? state : "normal";
  reviewSelect.value = reviewState;
  if (stateControls[reviewState]) activeControl = stateControls[reviewState];
  if (["anterior", "sesion", "incidencia", "correccion", "justificacion", "error-puerta"].includes(reviewState)) {
    levelFilter.value = "Primaria";
  }
  const reviewDates = { anterior: PREVIOUS_DATE, vacio: "2026-11-26" };
  dateFilter.value = reviewDates[reviewState] || SAMPLE_DATE;
  pendingFilter.checked = false;
  gateUnavailable = reviewState === "error-puerta";
  sectionFilter.value = "";
  fillSectionOptions();
  byId("gate-demo-status").textContent = "";
  renderBoard();

  if (updateUrl) updateAddress();
  if (reviewState === "pendientes-puerta") {
    const rows = availableDemoSections();
    const row = rows.find((item) => item.id === "p2b") || rows[0];
    if (row) openPending(row.id, SAMPLE_DATE, reviewSelect);
  }
  if (reviewState === "sesion") openSession("p2b", PREVIOUS_DATE, reviewSelect);
  if (reviewState === "incidencia") openIncident(reviewSelect);
  if (reviewState in requests) openRequest(reviewState, reviewSelect);
  if (reviewState === "exportar") openReport(reviewSelect);
}

byId("filters").addEventListener("submit", (event) => event.preventDefault());
byId("filters").addEventListener("change", (event) => {
  if (!dateFilter.value) dateFilter.value = SAMPLE_DATE;
  if (event.target === dateFilter) {
    stopSimulation();
    if (reviewState === "anterior" || reviewState === "vacio") {
      reviewState = "normal";
      reviewSelect.value = reviewState;
    }
  }
  byId("gate-demo-status").textContent = "";
  fillSectionOptions();
  renderBoard();
  updateAddress();
});
byId("sample-day").addEventListener("click", () => {
  dateFilter.value = SAMPLE_DATE;
  dateFilter.dispatchEvent(new Event("change", { bubbles: true }));
});
byId("show-gate").addEventListener("click", () => showControl("puerta"));
byId("show-classroom").addEventListener("click", () => showControl("aula"));
modeSelect.addEventListener("change", () => {
  configureControls(modeSelect.value, activeControl);
  setReviewState("normal");
});
reviewSelect.addEventListener("change", () => setReviewState(reviewSelect.value));
byId("export-button").addEventListener("click", (event) => openReport(event.currentTarget));

function stopSimulation() {
  window.clearInterval(simulationTimer);
  simulationTimer = undefined;
  simulationRemaining = 0;
  byId("gate-demo").textContent = "Simular ingresos";
}

function simulateEntry() {
  const options = dateFilter.value === SAMPLE_DATE && activeControl === "puerta" ? availableDemoSections() : [];
  if (!options.length) {
    stopSimulation();
    byId("gate-demo-status").textContent = "No hay ingresos pendientes en esta selección.";
    renderBoard();
    return;
  }
  const row = options[(SIMULATED_BATCH_SIZE - simulationRemaining) % options.length];
  const ordinal = gateEntries(row, SAMPLE_DATE) + 1;
  const count = demoEvents.filter((event) => event.row.level === row.level).length;
  const time = gateTime(levels[row.level].sampleMinute + count + 1);
  demoEvents.push({ row, ordinal, time });
  simulationRemaining -= 1;
  if (simulationRemaining === 0 || availableDemoSections().length === 0) stopSimulation();

  const action = document.activeElement?.dataset.action;
  renderBoard();
  if (action) {
    const buttons = [...byId("sections-content").querySelectorAll("button[data-action]")];
    (buttons.find((button) => button.dataset.action === action) || byId("sections-title")).focus({ preventScroll: true });
  }
  byId("gate-demo-status").textContent = `Ingreso de ejemplo confirmado en ${row.name} a las ${time}.`;
}

byId("gate-demo").addEventListener("click", () => {
  if (simulationTimer) {
    stopSimulation();
    byId("gate-demo-status").textContent = "Simulación en pausa.";
    return;
  }
  simulationRemaining = SIMULATED_BATCH_SIZE;
  simulationTimer = window.setInterval(simulateEntry, 1600);
  simulateEntry();
});

function refresh() {
  if (reviewState === "cargando") setReviewState("normal");
  if (reviewState === "error-puerta") {
    reviewState = "normal";
    reviewSelect.value = reviewState;
    updateAddress();
  }
  gateUnavailable = false;
  renderBoard();
  showFeedback("Datos de ejemplo actualizados.");
}

byId("refresh-button").addEventListener("click", refresh);
byId("board").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "reset") setReviewState("normal");
  if (action === "retry-gate") {
    refresh();
    byId("sections-title").focus();
  }
  if (action === "incidencia") openIncident(button);
  if (action === "sesion") openSession("p2b", PREVIOUS_DATE, button);
  if (action.startsWith("session/")) openSession(action.split("/")[1], dateFilter.value, button);
  if (action.startsWith("pending/")) openPending(action.split("/")[1], dateFilter.value, button);
  if (Object.hasOwn(requests, action)) openRequest(action, button);
});
detail.addEventListener("click", (event) => {
  if (event.target === detail || event.target.closest("[data-close]")) detail.close();
});
detail.addEventListener("close", () => {
  if (dialogTrigger?.isConnected) dialogTrigger.focus();
});

const menuButton = byId("menu-button");
const sidebarBackdrop = byId("sidebar-backdrop");
function setMenu(open) {
  document.documentElement.classList.toggle("nav-open", open);
  document.body.classList.toggle("nav-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Cerrar navegación" : "Abrir navegación");
  sidebarBackdrop.hidden = !open;
}
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") === "false"));
sidebarBackdrop.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuButton.focus();
  }
});

const reviewParams = new URLSearchParams(window.location.search);
configureControls(reviewParams.get("modo"), reviewParams.get("vista"));
levelFilter.value = reviewParams.get("nivel") === "secundaria" ? "Secundaria" : "Primaria";
setReviewState(reviewParams.get("estado"), false);
