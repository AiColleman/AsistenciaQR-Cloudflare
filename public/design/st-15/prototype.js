const el = (id) => document.getElementById(id);
const sidebar = el('sidebar');
const menuButton = el('menuButton');
const sidebarBackdrop = el('sidebarBackdrop');
const settingsToggle = el('settingsToggle');
const settingsChildren = el('settingsChildren');
const narrowScreen = window.matchMedia('(max-width: 820px)');

const escapeHtml = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

// Datos estrictamente sintéticos institucionales (cero nombres reales/inventados de menores)
const schoolSections = [
  {
    id: 'sec-1a',
    label: '1.° Grado · Sección A',
    levelKey: 'PRIMARIA',
    levelShift: 'Primaria · Mañana',
    room: 'Salón 104',
    expected: 8,
    registered: 0,
    state: 'PLANNED',
    isTutorSuggested: true,
    owner: null,
    openedAt: null,
    minutesOpen: 0,
    closedAt: null,
    version: 1,
  },
  {
    id: 'sec-2a',
    label: '2.° Grado · Sección A',
    levelKey: 'PRIMARIA',
    levelShift: 'Primaria · Mañana',
    room: 'Salón 105',
    expected: 26,
    registered: 0,
    state: 'PLANNED',
    isTutorSuggested: false,
    owner: null,
    openedAt: null,
    minutesOpen: 0,
    closedAt: null,
    version: 1,
  },
  {
    id: 'sec-2b',
    label: '2.° Grado · Sección B',
    levelKey: 'PRIMARIA',
    levelShift: 'Primaria · Mañana',
    room: 'Salón 106',
    expected: 28,
    registered: 19,
    state: 'OPEN',
    isTutorSuggested: false,
    owner: 'Docente titular 02',
    openedAt: '08:06:12',
    minutesOpen: 9,
    closedAt: null,
    version: 3,
  },
  {
    id: 'sec-3b',
    label: '3.° Grado · Sección B',
    levelKey: 'PRIMARIA',
    levelShift: 'Primaria · Mañana',
    room: 'Salón 202',
    expected: 28,
    registered: 26,
    state: 'CLOSED',
    isTutorSuggested: false,
    owner: 'Docente titular 03',
    openedAt: '08:04:10',
    minutesOpen: 0,
    closedAt: '08:25:40',
    version: 2,
  },
  {
    id: 'sec-1s',
    label: '1.° Secundaria · Sección A',
    levelKey: 'SECUNDARIA',
    levelShift: 'Secundaria · Tarde',
    room: 'Salón 301',
    expected: 30,
    registered: 14,
    state: 'OPEN',
    isTutorSuggested: false,
    owner: 'Docente titular 04',
    openedAt: '13:05:00',
    minutesOpen: 52,
    closedAt: null,
    version: 4,
  },
  {
    id: 'sec-2s',
    label: '2.° Secundaria · Sección B',
    levelKey: 'SECUNDARIA',
    levelShift: 'Secundaria · Tarde',
    room: 'Salón 304',
    expected: 28,
    registered: 25,
    state: 'CLOSED',
    isTutorSuggested: false,
    owner: 'Docente titular 05',
    openedAt: '13:04:15',
    minutesOpen: 0,
    closedAt: '13:29:18',
    version: 2,
  },
];

let activeRoster = [
  { id: 'stu-01', code: 'EST-2026-0101', label: 'Estudiante sintético 01', status: 'PENDING', method: null, time: null, noGateEntry: false },
  { id: 'stu-02', code: 'EST-2026-0102', label: 'Estudiante sintético 02', status: 'PENDING', method: null, time: null, noGateEntry: false },
  { id: 'stu-03', code: 'EST-2026-0103', label: 'Estudiante sintético 03', status: 'PENDING', method: null, time: null, noGateEntry: true },
  { id: 'stu-04', code: 'EST-2026-0104', label: 'Estudiante sintético 04', status: 'PENDING', method: null, time: null, noGateEntry: false },
  { id: 'stu-05', code: 'EST-2026-0105', label: 'Estudiante sintético 05', status: 'PENDING', method: null, time: null, noGateEntry: false },
  { id: 'stu-06', code: 'EST-2026-0106', label: 'Estudiante sintético 06', status: 'PENDING', method: null, time: null, noGateEntry: true },
  { id: 'stu-07', code: 'EST-2026-0107', label: 'Estudiante sintético 07', status: 'PENDING', method: null, time: null, noGateEntry: false },
  { id: 'stu-08', code: 'EST-2026-0108', label: 'Estudiante sintético 08', status: 'PENDING', method: null, time: null, noGateEntry: false },
];

const sampleClosedRoster = [
  { id: 'c-01', code: 'EST-2026-0301', label: 'Estudiante sintético 31', status: 'PRESENT', method: 'QR verificado', time: '08:06:18' },
  { id: 'c-02', code: 'EST-2026-0302', label: 'Estudiante sintético 32', status: 'PRESENT', method: 'QR verificado', time: '08:07:02' },
  { id: 'c-03', code: 'EST-2026-0303', label: 'Estudiante sintético 33', status: 'PRESENT', method: 'Manual con foto', time: '08:11:34' },
  { id: 'c-04', code: 'EST-2026-0304', label: 'Estudiante sintético 34', status: 'PRESENT', method: 'QR verificado', time: '08:12:41' },
  { id: 'c-05', code: 'EST-2026-0305', label: 'Estudiante sintético 35', status: 'PRESENT', method: 'QR verificado', time: '08:14:09' },
  { id: 'c-06', code: 'EST-2026-0306', label: 'Estudiante sintético 36', status: 'PRESENT', method: 'QR verificado', time: '08:16:50' },
  { id: 'c-07', code: 'EST-2026-0307', label: 'Estudiante sintético 37', status: 'UNRECORDED', method: 'Sin registro al cierre', time: null },
  { id: 'c-08', code: 'EST-2026-0308', label: 'Estudiante sintético 38', status: 'UNRECORDED', method: 'Sin registro al cierre', time: null },
];

const params = new URLSearchParams(window.location.search);
const currentRole = params.get('rol') === 'admin' ? 'ADMIN' : 'TEACHER';

let myActiveSectionId = null; // Regla DEC-21: máximo 1 lista activa a la vez por docente
let pendingStartSectionId = null;
let detailSectionId = null;
let takeoverSectionId = null;
let reopenSectionId = null;

let shiftFilter = 'ALL';
let boardSearch = '';
let rosterFilter = 'ALL';
let rosterQuery = '';
let adminShiftFilter = 'ALL';
let adminStateFilter = 'ALL';
let adminSearch = '';
let classModuleEnabled = true;

let activePreview = null;
let manualTarget = null;
let rectifyTarget = null;
let activeStream = null;
let cameraOn = false;
let ttlTimer = null;

function setMenu(open, restoreFocus = false) {
  document.body.classList.toggle('nav-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
  sidebarBackdrop.hidden = !open;
  sidebar.inert = narrowScreen.matches && !open;
  if (restoreFocus) menuButton.focus();
}

if (settingsToggle) {
  settingsToggle.addEventListener('click', () => {
    const open = settingsToggle.getAttribute('aria-expanded') !== 'true';
    settingsToggle.setAttribute('aria-expanded', String(open));
    settingsChildren.hidden = !open;
  });
}

setMenu(false);
narrowScreen.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
sidebarBackdrop.addEventListener('click', () => setMenu(false, true));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false, true);
});

function showBanner(title, desc, options = {}) {
  const b = el('classBanner');
  el('classBannerTitle').textContent = title;
  el('classBannerDesc').textContent = desc;
  b.className = `class-banner${options.tone ? ` is-${options.tone}` : ''}`;
  const btn = el('classBannerAction');
  if (options.actionLabel) {
    btn.textContent = options.actionLabel;
    btn.hidden = false;
  } else {
    btn.hidden = true;
  }
  b.hidden = false;
}

function hideBanner() {
  el('classBanner').hidden = true;
}

function stopCamera() {
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
  cameraOn = false;
  el('cameraFeed').srcObject = null;
  el('cameraFeed').hidden = true;
}

function showDesk(mode) {
  el('deskIdle').hidden = mode !== 'idle';
  el('deskPreview').hidden = mode !== 'preview';
  el('deskConfirmed').hidden = mode !== 'confirmed';
}

function applyRoleChrome() {
  const isAdmin = currentRole === 'ADMIN';
  el('teacherNav').hidden = isAdmin;
  el('adminNav').hidden = !isAdmin;
  el('adminChannelHeader').hidden = !isAdmin;
  el('roleBadgeLabel').textContent = isAdmin ? 'Dirección institucional · Administrador' : 'Docente titular 01 · Docente';
  el('breadcrumbs').innerHTML = isAdmin
    ? '<li>Asistencia</li><li aria-hidden="true">/</li><li aria-current="page">Monitor de aulas</li>'
    : '<li>Mi espacio</li><li aria-hidden="true">/</li><li aria-current="page">Asistencia en aula</li>';

  if (isAdmin) {
    el('pageTitle').textContent = 'Monitor en tiempo real de aulas';
    el('pageSubtitle').textContent =
      'Supervisa qué secciones están pasando lista ahora mismo, detecta salones sin docente y destraba o reabre sesiones con auditoría.';
  } else {
    el('pageTitle').textContent = 'Asistencia en aula';
    el('pageSubtitle').textContent =
      'Elige una sección disponible del día para pasar lista. Solo puedes tener una lista activa a la vez; sin tardanzas ni faltas.';
  }
}

function renderTeacherBoard() {
  const q = boardSearch.trim().toLowerCase();
  const visible = schoolSections.filter((s) => {
    if (shiftFilter !== 'ALL' && s.levelKey !== shiftFilter) return false;
    if (q && !`${s.label} ${s.room} ${s.levelShift} ${s.owner || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const available = visible
    .filter((s) => s.state === 'PLANNED')
    .sort((a, b) => Number(b.isTutorSuggested) - Number(a.isTutorSuggested));
  const locked = visible.filter((s) => s.state !== 'PLANNED');

  el('availableCountPill').textContent = `${available.length} disponibles`;
  el('lockedCountPill').textContent = `${locked.length} en curso / cerradas`;

  const availEl = el('availableSectionsList');
  if (!available.length) {
    availEl.innerHTML =
      '<div class="empty-board-row">No quedan secciones pendientes de iniciar con el filtro actual. Todas las listas del día ya están en curso o finalizadas.</div>';
  } else {
    availEl.innerHTML = available
      .map(
        (s) => `<div class="section-row${s.isTutorSuggested ? ' is-suggested' : ''}">
          <div class="section-row-info">
            <div class="section-row-title">
              <strong>${escapeHtml(s.label)}</strong>
              ${s.isTutorSuggested ? '<span class="tutor-badge">Sugerida · Tutoría</span>' : ''}
            </div>
            <span class="section-row-sub">${escapeHtml(s.levelShift)} · ${escapeHtml(s.room)} (informativo) · ${s.expected} estudiantes</span>
          </div>
          <div class="section-row-right">
            <button class="button button-primary" type="button" data-start-id="${s.id}">Iniciar lista</button>
          </div>
        </div>`
      )
      .join('');
  }

  const lockedEl = el('lockedSectionsList');
  if (!locked.length) {
    lockedEl.innerHTML = '<div class="empty-board-row">Aún no hay secciones iniciadas ni cerradas en este filtro.</div>';
  } else {
    lockedEl.innerHTML = locked
      .map((s) => {
        const isLive = s.state === 'OPEN';
        const statusChip = isLive
          ? `<span class="locked-owner-chip is-live-other"><i class="live-dot" aria-hidden="true"></i>En curso · ${escapeHtml(s.owner)} (${s.registered}/${s.expected} · hace ${s.minutesOpen} min)</span>`
          : `<span class="locked-owner-chip">Finalizada · ${escapeHtml(s.owner)} (${s.registered} reg. · ${s.expected - s.registered} no reg.)</span>`;
        const actionBtn = isLive
          ? '<span class="section-row-sub">Bloqueada mientras está en curso</span>'
          : `<button class="row-btn row-btn-undo" type="button" data-inspect-id="${s.id}">Ver acta</button>`;
        return `<div class="section-row is-locked">
          <div class="section-row-info">
            <div class="section-row-title"><strong>${escapeHtml(s.label)}</strong></div>
            <span class="section-row-sub">${escapeHtml(s.levelShift)} · ${escapeHtml(s.room)} (informativo)</span>
          </div>
          <div class="section-row-right">
            ${statusChip}
            ${actionBtn}
          </div>
        </div>`;
      })
      .join('');
  }
}

function renderTeacherActiveSession() {
  const sec = schoolSections.find((s) => s.id === myActiveSectionId);
  if (!sec) return;

  const presentCount = activeRoster.filter((r) => r.status === 'PRESENT').length;
  const pendingCount = activeRoster.length - presentCount;
  const pct = activeRoster.length ? Math.round((presentCount / activeRoster.length) * 100) : 0;

  sec.registered = presentCount;
  el('openSectionHeading').textContent = sec.label;
  el('openSectionSub').textContent = `${sec.levelShift} · ${sec.room} (informativo) · Responsable único: ${sec.owner}`;
  el('kpiExpected').textContent = String(activeRoster.length);
  el('kpiRegistered').textContent = String(presentCount);
  el('kpiPending').textContent = String(pendingCount);
  el('sessionProgressFill').style.width = `${pct}%`;
  el('sessionProgressText').textContent = `${presentCount} de ${activeRoster.length} registrados · sin tardanza ni falta`;

  // Regla DEC-21: liberar sección solo permitido cuando tiene 0 registros confirmados
  el('releaseEmptyBtn').hidden = presentCount > 0;
  el('prepareCloseBtn').disabled = Boolean(activePreview);

  const q = rosterQuery.trim().toLowerCase();
  const rows = activeRoster.filter((r) => {
    if (rosterFilter === 'PENDING' && r.status !== 'PENDING') return false;
    if (rosterFilter === 'PRESENT' && r.status !== 'PRESENT') return false;
    if (q && !`${r.code} ${r.label}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = el('rosterTableBody');
  tbody.innerHTML = rows.length
    ? rows
        .map((r) => {
          const isPresent = r.status === 'PRESENT';
          const badge = isPresent
            ? '<span class="status-badge is-present">Registrado</span>'
            : '<span class="status-badge is-pending">Pendiente</span>';
          const detail = isPresent ? `${escapeHtml(r.method)} · ${escapeHtml(r.time)}` : 'En espera de registro';
          const action = isPresent
            ? `<button class="row-btn row-btn-undo" type="button" data-rectify-id="${r.id}"><svg class="icon" aria-hidden="true"><use href="#undo"/></svg>Retirar</button>`
            : `<button class="row-btn row-btn-mark" type="button" data-manual-id="${r.id}" ${activePreview ? 'disabled' : ''}>Marcar sin carnet</button>`;
          const indep = r.noGateEntry ? '<span class="gate-indep-tag">Sin ingreso en puerta · permitido en aula</span>' : '';
          return `<tr>
            <td class="stu-cell"><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.code)}</small>${indep}</td>
            <td>${badge}</td>
            <td>${detail}</td>
            <td class="col-actions">${action}</td>
          </tr>`;
        })
        .join('')
    : '<tr><td colspan="4" class="empty-board-row">Sin coincidencias en el padrón de esta sección.</td></tr>';
}

function renderAdminTower() {
  const total = schoolSections.length;
  const live = schoolSections.filter((s) => s.state === 'OPEN');
  const pending = schoolSections.filter((s) => s.state === 'PLANNED');
  const closed = schoolSections.filter((s) => s.state === 'CLOSED');
  const closedReg = closed.reduce((acc, s) => acc + s.registered, 0);
  const closedUnrec = closed.reduce((acc, s) => acc + (s.expected - s.registered), 0);

  el('adminKpiTotal').textContent = String(total);
  el('adminKpiLive').textContent = String(live.length);
  el('adminKpiPending').textContent = String(pending.length);
  el('adminKpiClosed').textContent = String(closed.length);
  el('adminKpiClosedSub').textContent = `${closedReg} registrados · ${closedUnrec} «No registrado»`;

  const q = adminSearch.trim().toLowerCase();
  const rows = schoolSections.filter((s) => {
    if (adminShiftFilter !== 'ALL' && s.levelKey !== adminShiftFilter) return false;
    if (adminStateFilter !== 'ALL' && s.state !== adminStateFilter) return false;
    if (q && !`${s.label} ${s.room} ${s.owner || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = el('adminTowerBody');
  tbody.innerHTML = rows.length
    ? rows
        .map((s) => {
          const pct = s.expected ? Math.round((s.registered / s.expected) * 100) : 0;
          let stateBadge = '';
          let ownerCell = '';
          let actionsHtml = '';

          if (s.state === 'OPEN') {
            const isStale = s.minutesOpen >= 45;
            stateBadge = isStale
              ? '<span class="status-badge is-alert">Abierta sin cerrar</span>'
              : '<span class="status-badge is-present"><i class="live-dot" aria-hidden="true"></i>Tomándose ahora</span>';
            ownerCell = `<strong>${escapeHtml(s.owner)}</strong><br><small>Abierta ${escapeHtml(s.openedAt)} · hace ${s.minutesOpen} min</small>${isStale ? '<span class="stale-hint">Supera 45 min abierta · verificar cierre</span>' : ''}`;
            actionsHtml = `
              <button class="row-btn row-btn-undo" type="button" data-inspect-id="${s.id}"><svg class="icon" aria-hidden="true"><use href="#eye"/></svg>Ver en vivo</button>
              <button class="row-btn row-btn-mark" type="button" data-takeover-id="${s.id}"><svg class="icon" aria-hidden="true"><use href="#unlock"/></svg>Destrabar / Control</button>`;
          } else if (s.state === 'PLANNED') {
            stateBadge = '<span class="status-badge is-pending">Sin iniciar</span>';
            ownerCell = '<span class="section-row-sub">Sin docente activo aún</span>';
            actionsHtml = `<button class="row-btn row-btn-mark" type="button" data-start-id="${s.id}">Abrir (emergencia)</button>`;
          } else {
            stateBadge = '<span class="status-badge is-unrecorded">Finalizada</span>';
            ownerCell = `<strong>${escapeHtml(s.owner)}</strong><br><small>Cerrada ${escapeHtml(s.closedAt)} · v${s.version}</small>`;
            actionsHtml = `
              <button class="row-btn row-btn-undo" type="button" data-inspect-id="${s.id}">Ver acta</button>
              <button class="row-btn row-btn-mark" type="button" data-reopen-id="${s.id}">Reabrir lista</button>`;
          }

          return `<tr>
            <td class="stu-cell"><strong>${escapeHtml(s.label)}</strong><small>${escapeHtml(s.levelShift)} · ${escapeHtml(s.room)}</small></td>
            <td>${stateBadge}</td>
            <td>${ownerCell}</td>
            <td>
              <div class="mini-progress-wrap">
                <div class="mini-progress-track"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
                <span class="mini-progress-label">${s.registered}/${s.expected} registrados</span>
              </div>
            </td>
            <td class="col-actions"><div class="admin-row-actions">${actionsHtml}</div></td>
          </tr>`;
        })
        .join('')
    : '<tr><td colspan="5" class="empty-board-row">No hay secciones que coincidan con el filtro aplicado.</td></tr>';
}

function renderDetailView(secId) {
  const sec = schoolSections.find((s) => s.id === secId) || schoolSections[3];
  const isClosed = sec.state === 'CLOSED';
  el('closedHeading').textContent = isClosed ? `Acta finalizada · ${sec.label}` : `Inspección en vivo · ${sec.label}`;
  el('closedVersionPill').textContent = isClosed ? `Cierre v${sec.version} · Solo consulta` : 'En vivo · Lectura sin interrumpir';
  el('closedVersionPill').className = `session-pill ${isClosed ? 'is-closed' : 'is-open'}`;
  el('closedSubtitle').textContent = isClosed
    ? 'El registro ordinario está bloqueado. Los estudiantes sin registro al cierre permanecen como «No registrado» y no cuentan como falta.'
    : `Estás viendo el avance en tiempo real mientras ${sec.owner} toma lista, sin quitarle el control de la sesión.`;
  el('openLateRequestBtn').hidden = !isClosed;

  el('closedExpected').textContent = String(sampleClosedRoster.length);
  el('closedRegistered').textContent = String(sampleClosedRoster.filter((r) => r.status === 'PRESENT').length);
  el('closedUnrecorded').textContent = String(sampleClosedRoster.filter((r) => r.status !== 'PRESENT').length);
  el('closedQuality').textContent = 'Normal';

  el('closedSectionMeta').textContent = `${sec.label} · ${sec.room}`;
  el('closedOpenedMeta').textContent = `${sec.openedAt || '08:05:00'} · ${sec.owner || 'Docente titular'}`;
  el('closedClosedMeta').textContent = isClosed ? `${sec.closedAt} · ${sec.owner}` : `En curso desde hace ${sec.minutesOpen} min`;

  el('closedTableBody').innerHTML = sampleClosedRoster
    .map((r) => {
      const badge =
        r.status === 'PRESENT'
          ? '<span class="status-badge is-present">Registrado</span>'
          : isClosed
            ? '<span class="status-badge is-unrecorded">No registrado</span>'
            : '<span class="status-badge is-pending">Pendiente</span>';
      return `<tr>
        <td class="stu-cell"><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.code)}</small></td>
        <td>${badge}</td>
        <td>${escapeHtml(r.time || '—')}</td>
        <td>${escapeHtml(r.method)}</td>
      </tr>`;
    })
    .join('');

  el('closedHistoryList').innerHTML = isClosed
    ? `<li><span><strong>Cierre definitivo confirmado (v${sec.version})</strong> · Sin faltas automáticas (DEC-18)</span><span>${escapeHtml(sec.closedAt)} · ${escapeHtml(sec.owner)}</span></li>
       <li><span><strong>Sesión diaria iniciada</strong> · Padrón esperado fijado</span><span>${escapeHtml(sec.openedAt)} · ${escapeHtml(sec.owner)}</span></li>`
    : `<li><span><strong>Sesión en curso</strong> · Responsable único activo: ${escapeHtml(sec.owner)}</span><span>Iniciada ${escapeHtml(sec.openedAt)}</span></li>`;
}

function renderScreen() {
  applyRoleChrome();
  el('teacherBoardView').hidden = true;
  el('teacherActiveView').hidden = true;
  el('adminTowerView').hidden = true;
  el('closedDetailView').hidden = true;

  if (!classModuleEnabled) {
    el('sessionStatePill').textContent = 'Módulo de aula desactivado';
    el('sessionStatePill').className = 'session-pill is-closed';
    showBanner(
      'El control de asistencia en aula está desactivado para este colegio',
      'Según la configuración institucional (DEC-20), el colegio opera sin listas de aula. Los registros históricos se conservan y el control de puerta sigue operando de manera independiente.',
      { tone: 'neutral' }
    );
    return;
  }

  if (detailSectionId) {
    el('closedDetailView').hidden = false;
    renderDetailView(detailSectionId);
    return;
  }

  if (myActiveSectionId) {
    // Regla DEC-21: al tener una lista abierta, desaparecen todas las demás secciones
    el('teacherActiveView').hidden = false;
    el('sessionStatePill').textContent = '1 lista activa en curso';
    el('sessionStatePill').className = 'session-pill is-open';
    renderTeacherActiveSession();
    return;
  }

  if (currentRole === 'ADMIN') {
    el('adminTowerView').hidden = false;
    el('sessionStatePill').textContent = 'Monitor en vivo · 2026-03-02';
    el('sessionStatePill').className = 'session-pill is-open';
    renderAdminTower();
  } else {
    el('teacherBoardView').hidden = false;
    el('sessionStatePill').textContent = 'Sin lista activa · 2026-03-02';
    el('sessionStatePill').className = 'session-pill is-planned';
    renderTeacherBoard();
  }
}

function openPreviewSheet(cfg) {
  if (ttlTimer) clearInterval(ttlTimer);
  activePreview = cfg;
  el('opticalChamber').dataset.scannerState = 'locked';
  el('chamberStatusLabel').textContent = 'Lector en pausa · verificando identidad';
  el('overlayTitle').textContent = 'Lector bloqueado durante la verificación';
  el('overlayDesc').textContent = 'Confirma o cancela la ficha actual antes de presentar el siguiente carnet.';

  el('previewPhotoBox').classList.toggle('is-missing', !cfg.hasPhoto);
  el('previewPhotoSeal').textContent = cfg.hasPhoto ? 'Foto privada verificada' : 'Sin fotografía cargada';
  el('previewMethodTag').textContent = cfg.method === 'MANUAL' ? 'Registro manual sin carnet' : 'Lectura QR de sección';
  el('previewStudentName').textContent = cfg.label;
  el('previewStudentCode').textContent = cfg.code;
  el('previewStudentSection').textContent = cfg.section;
  el('previewObservedTime').textContent = `Hora servidor: ${cfg.observedTime} (no calcula tardanza)`;

  if (cfg.alertTitle) {
    el('previewAlertTitle').textContent = cfg.alertTitle;
    el('previewAlertDesc').textContent = cfg.alertDesc;
    el('previewAlert').hidden = false;
  } else {
    el('previewAlert').hidden = true;
  }

  showDesk('preview');
  renderTeacherActiveSession();

  let sec = cfg.ttl ?? 28;
  const tick = () => {
    el('ttlText').textContent = `00:${String(Math.max(0, sec)).padStart(2, '0')} para confirmar`;
    el('ttlBar').style.width = `${Math.max(0, (sec / 30) * 100).toFixed(1)}%`;
  };
  tick();
  ttlTimer = window.setInterval(() => {
    sec -= 1;
    if (sec <= 0) {
      clearInterval(ttlTimer);
      ttlTimer = null;
      activePreview = null;
      showBanner('La vista previa de 30 s expiró', 'No se guardó ningún registro. Presenta nuevamente el carnet o marca desde la lista.', { tone: 'warning' });
      showDesk('idle');
      renderTeacherActiveSession();
      return;
    }
    tick();
  }, 1000);
}

// ============================================================
// EVENTOS DE INTERACCIÓN
// ============================================================
document.querySelectorAll('[data-shift-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    shiftFilter = btn.dataset.shiftFilter;
    document.querySelectorAll('[data-shift-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderTeacherBoard();
  });
});

el('boardSearchInput').addEventListener('input', (e) => {
  boardSearch = e.target.value;
  renderTeacherBoard();
});

el('adminShiftFilter').addEventListener('change', (e) => {
  adminShiftFilter = e.target.value;
  renderAdminTower();
});

el('adminStateFilter').addEventListener('change', (e) => {
  adminStateFilter = e.target.value;
  renderAdminTower();
});

el('adminSearchInput').addEventListener('input', (e) => {
  adminSearch = e.target.value;
  renderAdminTower();
});

el('adminClassToggle').addEventListener('change', (e) => {
  classModuleEnabled = e.target.checked;
  if (classModuleEnabled) hideBanner();
  renderScreen();
});

// Delegación global de clics en listas de secciones (Docente y Admin)
document.addEventListener('click', (e) => {
  const startBtn = e.target.closest('[data-start-id]');
  if (startBtn) {
    const sec = schoolSections.find((s) => s.id === startBtn.dataset.startId);
    if (!sec) return;
    pendingStartSectionId = sec.id;
    el('confirmStartSectionName').textContent = `${sec.label} (${sec.levelShift})`;
    el('confirmStartSectionMeta').textContent = `${sec.expected} estudiantes habilitados · ${sec.room} (informativo)`;
    const dlg = el('confirmStartDialog');
    dlg.returnValue = '';
    dlg.showModal();
    return;
  }

  const inspectBtn = e.target.closest('[data-inspect-id]');
  if (inspectBtn) {
    detailSectionId = inspectBtn.dataset.inspectId;
    hideBanner();
    renderScreen();
    return;
  }

  const takeoverBtn = e.target.closest('[data-takeover-id]');
  if (takeoverBtn) {
    const sec = schoolSections.find((s) => s.id === takeoverBtn.dataset.takeoverId);
    if (!sec) return;
    takeoverSectionId = sec.id;
    el('takeoverSectionName').textContent = sec.label;
    el('takeoverOwnerMeta').textContent = `Abierta por ${sec.owner} (${sec.registered}/${sec.expected})`;
    el('takeoverReason').value = '';
    el('takeoverError').hidden = true;
    const dlg = el('adminTakeoverDialog');
    dlg.returnValue = '';
    dlg.showModal();
    return;
  }

  const reopenBtn = e.target.closest('[data-reopen-id]');
  if (reopenBtn) {
    const sec = schoolSections.find((s) => s.id === reopenBtn.dataset.reopenId);
    if (!sec) return;
    reopenSectionId = sec.id;
    el('reopenSectionName').textContent = sec.label;
    el('reopenSummaryMeta').textContent = `Cerrada por ${sec.owner} · ${sec.registered} reg. · ${sec.expected - sec.registered} no reg.`;
    el('reopenReason').value = '';
    el('reopenError').hidden = true;
    const dlg = el('adminReopenDialog');
    dlg.returnValue = '';
    dlg.showModal();
  }
});

// Candado de confirmación de apertura (DEC-21)
el('confirmStartDialog').addEventListener('close', () => {
  if (el('confirmStartDialog').returnValue !== 'confirm' || !pendingStartSectionId) return;
  const sec = schoolSections.find((s) => s.id === pendingStartSectionId);
  if (!sec) return;
  sec.state = 'OPEN';
  sec.owner = currentRole === 'ADMIN' ? 'Dirección institucional' : 'Docente titular 01';
  sec.openedAt = '08:12:00';
  sec.minutesOpen = 0;
  myActiveSectionId = sec.id;
  activeRoster = activeRoster.map((r) => ({ ...r, status: 'PENDING', method: null, time: null }));
  showBanner(
    `Lista diaria abierta en ${sec.label}`,
    'Mientras esté abierta solo verás esta sección. Si abriste por error y llevas 0 marcados, puedes cancelarla arriba.',
    { tone: 'success' }
  );
  renderScreen();
});

// Cancelar apertura con 0 registros (DEC-21)
el('releaseEmptyBtn').addEventListener('click', () => {
  const dlg = el('releaseEmptyDialog');
  dlg.returnValue = '';
  dlg.showModal();
});

el('releaseEmptyDialog').addEventListener('close', () => {
  if (el('releaseEmptyDialog').returnValue !== 'confirm' || !myActiveSectionId) return;
  const sec = schoolSections.find((s) => s.id === myActiveSectionId);
  if (sec) {
    sec.state = 'PLANNED';
    sec.owner = null;
    sec.openedAt = null;
    sec.registered = 0;
  }
  stopCamera();
  myActiveSectionId = null;
  activePreview = null;
  showBanner(
    'Apertura cancelada y sección liberada',
    'La sección volvió a «Disponibles para iniciar ahora» con registro en auditoría.',
    { tone: 'neutral' }
  );
  renderScreen();
});

// Acciones del padrón activo
document.querySelectorAll('[data-roster-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    rosterFilter = btn.dataset.rosterFilter;
    document.querySelectorAll('[data-roster-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderTeacherActiveSession();
  });
});

el('rosterSearchInput').addEventListener('input', (e) => {
  rosterQuery = e.target.value;
  renderTeacherActiveSession();
});

el('rosterTableBody').addEventListener('click', (e) => {
  const markBtn = e.target.closest('[data-manual-id]');
  if (markBtn) {
    manualTarget = activeRoster.find((r) => r.id === markBtn.dataset.manualId);
    if (!manualTarget) return;
    el('manualTargetName').textContent = manualTarget.label;
    el('manualTargetCode').textContent = manualTarget.code;
    el('manualIdentityCheck').checked = false;
    el('manualError').hidden = true;
    const dlg = el('manualDialog');
    dlg.returnValue = '';
    dlg.showModal();
    return;
  }
  const undoBtn = e.target.closest('[data-rectify-id]');
  if (undoBtn) {
    rectifyTarget = activeRoster.find((r) => r.id === undoBtn.dataset.rectifyId);
    if (!rectifyTarget) return;
    el('rectifyTargetName').textContent = rectifyTarget.label;
    el('rectifyTargetCode').textContent = rectifyTarget.code;
    el('rectifyReason').value = '';
    el('rectifyError').hidden = true;
    const dlg = el('rectifyDialog');
    dlg.returnValue = '';
    dlg.showModal();
  }
});

el('manualForm').addEventListener('submit', (e) => {
  if (e.submitter && e.submitter.value !== 'confirm') return;
  if (!el('manualIdentityCheck').checked) {
    e.preventDefault();
    el('manualError').textContent = 'Debes confirmar que verificaste presencialmente la identidad del estudiante.';
    el('manualError').hidden = false;
  }
});

el('manualDialog').addEventListener('close', () => {
  if (el('manualDialog').returnValue !== 'confirm' || !manualTarget) return;
  const sec = schoolSections.find((s) => s.id === myActiveSectionId);
  openPreviewSheet({
    studentId: manualTarget.id,
    code: manualTarget.code,
    label: manualTarget.label,
    section: sec ? `${sec.label} · ${sec.levelShift}` : '1.° Grado · Sección A',
    method: 'MANUAL',
    hasPhoto: true,
    observedTime: '08:14:20',
    alertTitle: 'Verificación manual sin carnet físico',
    alertDesc: 'Comprueba la fotografía privada antes de confirmar presencia en aula.',
    ttl: 28,
  });
});

el('rectifyForm').addEventListener('submit', (e) => {
  if (e.submitter && e.submitter.value !== 'confirm') return;
  if (el('rectifyReason').value.trim().length < 10) {
    e.preventDefault();
    el('rectifyError').textContent = 'Documenta un motivo verificable de al menos 10 caracteres.';
    el('rectifyError').hidden = false;
  }
});

el('rectifyDialog').addEventListener('close', () => {
  if (el('rectifyDialog').returnValue !== 'confirm' || !rectifyTarget) return;
  rectifyTarget.status = 'PENDING';
  rectifyTarget.method = null;
  rectifyTarget.time = null;
  showBanner('Registro retirado con auditoría', `${rectifyTarget.label} volvió a estado Pendiente.`, { tone: 'neutral' });
  renderTeacherActiveSession();
});

el('cancelPreviewBtn').addEventListener('click', () => {
  if (ttlTimer) clearInterval(ttlTimer);
  activePreview = null;
  el('opticalChamber').dataset.scannerState = cameraOn ? 'scanning' : 'standby';
  showDesk('idle');
  renderTeacherActiveSession();
});

el('confirmPresenceBtn').addEventListener('click', () => {
  if (!activePreview) return;
  if (ttlTimer) clearInterval(ttlTimer);
  const target = activeRoster.find((r) => r.id === activePreview.studentId);
  if (target) {
    target.status = 'PRESENT';
    target.method = activePreview.method === 'MANUAL' ? 'Manual con foto' : 'QR verificado';
    target.time = '08:14:24';
  }
  el('confirmedMeta').textContent = 'Hora confirmada por servidor: 08:14:24';
  el('confirmedStudent').textContent = `${activePreview.label} (${activePreview.code})`;
  el('confirmedMethod').textContent = activePreview.method === 'MANUAL' ? 'Manual con fotografía' : 'QR verificado';
  activePreview = null;
  el('opticalChamber').dataset.scannerState = cameraOn ? 'scanning' : 'standby';
  showDesk('confirmed');
  renderTeacherActiveSession();
});

el('nextStudentBtn').addEventListener('click', () => showDesk('idle'));

el('toggleCameraBtn').addEventListener('click', async () => {
  if (cameraOn) {
    stopCamera();
    el('opticalChamber').dataset.scannerState = 'standby';
    el('chamberStatusLabel').textContent = 'Cámara de aula en pausa';
    el('toggleCameraLabel').textContent = 'Activar cámara QR';
    return;
  }
  cameraOn = true;
  el('opticalChamber').dataset.scannerState = 'scanning';
  el('chamberStatusLabel').textContent = 'Cámara activa · esperando carnet QR';
  el('toggleCameraLabel').textContent = 'Pausar cámara';
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      el('cameraFeed').srcObject = activeStream;
      el('cameraFeed').hidden = false;
      await el('cameraFeed').play().catch(() => {});
    } catch {
      /* maqueta local */
    }
  }
});

// Cierre versionado (ST-18)
function openClosePreviewModal(opts = {}) {
  const present = activeRoster.filter((r) => r.status === 'PRESENT');
  const pending = activeRoster.filter((r) => r.status === 'PENDING');
  el('closeCountRegistered').textContent = String(present.length);
  el('closeCountUnrecorded').textContent = String(pending.length);
  el('closeUnrecordedList').innerHTML = pending.length
    ? pending.map((p) => `<li><strong>${escapeHtml(p.label)}</strong><span>${escapeHtml(p.code)} · No registrado</span></li>`).join('')
    : '<li><span>Todos los estudiantes de la sección cuentan con registro confirmado.</span></li>';
  if (opts.alertTitle) {
    el('closeDialogAlertTitle').textContent = opts.alertTitle;
    el('closeDialogAlertDesc').textContent = opts.alertDesc;
    el('closeDialogAlert').hidden = false;
  } else {
    el('closeDialogAlert').hidden = true;
  }
  el('confirmCloseBtn').disabled = Boolean(opts.disableConfirm);
  const dlg = el('closePreviewDialog');
  dlg.returnValue = '';
  dlg.showModal();
}

el('prepareCloseBtn').addEventListener('click', () => openClosePreviewModal());

el('closePreviewDialog').addEventListener('close', () => {
  if (el('closePreviewDialog').returnValue !== 'confirm' || !myActiveSectionId) return;
  const sec = schoolSections.find((s) => s.id === myActiveSectionId);
  if (sec) {
    sec.state = 'CLOSED';
    sec.closedAt = '08:28:10';
    sec.version += 1;
  }
  stopCamera();
  myActiveSectionId = null;
  showBanner(
    'Lista diaria cerrada y versionada',
    'Quienes no tuvieron registro quedaron como «No registrado» (sin falta). Ya puedes elegir otra sección si corresponde.',
    { tone: 'success' }
  );
  renderScreen();
});

// Acciones administrativas (Destrabar / Reabrir)
el('adminTakeoverForm').addEventListener('submit', (e) => {
  if (e.submitter && e.submitter.value !== 'confirm') return;
  if (el('takeoverReason').value.trim().length < 10) {
    e.preventDefault();
    el('takeoverError').textContent = 'Registra un motivo auditable de al menos 10 caracteres.';
    el('takeoverError').hidden = false;
  }
});

el('adminTakeoverDialog').addEventListener('close', () => {
  if (el('adminTakeoverDialog').returnValue !== 'confirm' || !takeoverSectionId) return;
  const sec = schoolSections.find((s) => s.id === takeoverSectionId);
  if (!sec) return;
  const mode = el('takeoverModeSelect').value;
  if (mode === 'RELEASE') {
    sec.state = 'PLANNED';
    sec.owner = null;
    sec.openedAt = null;
    sec.registered = 0;
    showBanner(`Sección ${sec.label} liberada administrativamente`, 'Volvió a estar disponible para que el docente correcto la inicie.', { tone: 'success' });
  } else {
    sec.owner = 'Dirección institucional';
    myActiveSectionId = sec.id;
    showBanner(`Control administrativo asumido en ${sec.label}`, 'Los registros previos se conservan intactos; puedes continuar o cerrar la lista.', { tone: 'success' });
  }
  renderScreen();
});

el('adminReopenForm').addEventListener('submit', (e) => {
  if (e.submitter && e.submitter.value !== 'confirm') return;
  if (el('reopenReason').value.trim().length < 10) {
    e.preventDefault();
    el('reopenError').textContent = 'Registra un motivo auditable de al menos 10 caracteres.';
    el('reopenError').hidden = false;
  }
});

el('adminReopenDialog').addEventListener('close', () => {
  if (el('adminReopenDialog').returnValue !== 'confirm' || !reopenSectionId) return;
  const sec = schoolSections.find((s) => s.id === reopenSectionId);
  if (sec) {
    sec.state = 'OPEN';
    sec.owner = 'Dirección institucional';
    sec.openedAt = '08:35:00';
    sec.minutesOpen = 0;
    sec.version += 1;
    showBanner(`Lista de ${sec.label} reabierta con auditoría`, 'Se conservó el historial de cierre y los presentes ya registrados.', { tone: 'success' });
  }
  renderScreen();
});

el('backFromDetailBtn').addEventListener('click', () => {
  detailSectionId = null;
  hideBanner();
  renderScreen();
});

el('openLateRequestBtn').addEventListener('click', () => {
  const unrec = sampleClosedRoster.filter((r) => r.status !== 'PRESENT');
  el('lateRequestStudent').innerHTML = unrec.map((u) => `<option value="${u.id}">${escapeHtml(u.label)} (${escapeHtml(u.code)})</option>`).join('');
  el('lateRequestReason').value = '';
  el('lateRequestError').hidden = true;
  const dlg = el('lateRequestDialog');
  dlg.returnValue = '';
  dlg.showModal();
});

el('lateRequestForm').addEventListener('submit', (e) => {
  if (e.submitter && e.submitter.value !== 'confirm') return;
  if (el('lateRequestReason').value.trim().length < 10) {
    e.preventDefault();
    el('lateRequestError').textContent = 'Documenta un motivo verificable de al menos 10 caracteres.';
    el('lateRequestError').hidden = false;
  }
});

el('lateRequestDialog').addEventListener('close', () => {
  if (el('lateRequestDialog').returnValue !== 'confirm') return;
  showBanner('Solicitud de registro posterior enviada', 'Quedó registrada en auditoría para decisión de tutoría o administración.', { tone: 'success' });
});

el('classBannerAction').addEventListener('click', hideBanner);

// Variantes URL (?rol=docente|admin y ?estado=...) sin controles de demo visibles
const estado = params.get('estado');

if (estado === 'abierta' || estado === 'abierta-cero') {
  const sec = schoolSections[0];
  sec.state = 'OPEN';
  sec.owner = 'Docente titular 01';
  sec.openedAt = '08:05:14';
  myActiveSectionId = sec.id;
  if (estado === 'abierta') {
    for (let i = 0; i < 5; i++) {
      activeRoster[i].status = 'PRESENT';
      activeRoster[i].method = i === 2 ? 'Manual con foto' : 'QR verificado';
      activeRoster[i].time = `08:0${6 + i}:12`;
    }
  }
  renderScreen();
} else if (estado === 'preview') {
  const sec = schoolSections[0];
  sec.state = 'OPEN';
  sec.owner = 'Docente titular 01';
  myActiveSectionId = sec.id;
  activeRoster[0].status = 'PRESENT';
  activeRoster[0].method = 'QR verificado';
  activeRoster[0].time = '08:06:12';
  renderScreen();
  openPreviewSheet({
    studentId: 'stu-03',
    code: 'EST-2026-0103',
    label: 'Estudiante sintético 03',
    section: '1.° Grado · Sección A · Primaria Mañana',
    method: 'QR',
    hasPhoto: true,
    observedTime: '08:11:32',
    ttl: 28,
  });
} else if (estado === 'otra-seccion') {
  const sec = schoolSections[0];
  sec.state = 'OPEN';
  sec.owner = 'Docente titular 01';
  myActiveSectionId = sec.id;
  renderScreen();
  el('opticalChamber').dataset.scannerState = 'error';
  el('chamberStatusLabel').textContent = 'Carnet de otra sección anual';
  el('overlayTitle').textContent = 'Este estudiante pertenece a 2.° Grado «B»';
  el('overlayDesc').textContent = 'Tienes abierta 1.° Grado «A». Si abriste la sección equivocada y llevas 0 registros, pulsa «Cancelar apertura» arriba.';
  showBanner('Carnet de otra sección detectado', 'No se registró presencia porque el estudiante no pertenece al padrón de 1.° Grado «A».', { tone: 'warning' });
} else if (estado === 'cierre-preview') {
  const sec = schoolSections[0];
  sec.state = 'OPEN';
  sec.owner = 'Docente titular 01';
  myActiveSectionId = sec.id;
  for (let i = 0; i < 5; i++) {
    activeRoster[i].status = 'PRESENT';
    activeRoster[i].method = 'QR verificado';
    activeRoster[i].time = `08:0${6 + i}:12`;
  }
  renderScreen();
  openClosePreviewModal();
} else if (estado === 'cerrada') {
  detailSectionId = 'sec-3b';
  renderScreen();
} else if (estado === 'modulo-desactivado') {
  classModuleEnabled = false;
  el('adminClassToggle').checked = false;
  renderScreen();
} else if (estado === 'sin-conexion') {
  el('netPill').classList.add('is-offline');
  el('netLabel').textContent = 'Sin conexión · Solo consulta';
  renderScreen();
  showBanner('Sin conexión con el servidor institucional', 'No se inician listas ni se guardan presencias sin conexión real al servidor.');
} else {
  renderScreen();
}
