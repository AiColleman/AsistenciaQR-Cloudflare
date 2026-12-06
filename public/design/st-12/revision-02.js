'use strict';

const byId = (id) => document.getElementById(id);
const search = byId('student-search');
const progress = byId('progress-list');
const arrivals = byId('arrivals-list');
const results = byId('search-results');
const dialog = byId('close-dialog');
const shiftButtons = [...document.querySelectorAll('[data-shift]')];
const statusButtons = [...document.querySelectorAll('[data-status]')];
const surfaces = [...document.querySelectorAll('.spotlight-surface')];

const givenNames = ['Ana', 'Mateo', 'Emilia', 'Diego', 'Renata', 'Gabriel', 'Inés', 'Tomás', 'Valeria', 'Nicolás', 'Elena', 'Ismael', 'Julia', 'Samuel', 'Lucía', 'Joaquín', 'Daniela', 'Adrián', 'Camila', 'Lucas'];
const familyNames = ['Paredes', 'Salazar', 'Mendoza', 'Navarro', 'Campos', 'Rivas', 'Delgado', 'Fuentes', 'Cordero', 'Luna', 'Santos', 'Acosta', 'Paz', 'Cabrera', 'Cornejo', 'Montes', 'Mejía', 'Rosales', 'Contreras', 'Lagos'];
const statusLabels = { 'on-time': 'A tiempo', late: 'Tardanza', pending: 'Sin ingreso', excused: 'Exento' };
const statusOrder = Object.keys(statusLabels);
const comparer = new Intl.Collator('es-PE');
const fold = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function formatTime(seconds) {
  return [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0')).join(':');
}

function makeShift(code, cutoff, specs) {
  let index = 0;
  const sections = specs.map(({ grade, rawName, entries, late = 0, offset = 0, excused = false }, sectionIndex) => {
    const ordinal = rawName.match(/^(\d+)\s*\.?\s*[°º]\s*/);
    const name = ordinal && grade.startsWith(`${ordinal[1]}.`) ? rawName.slice(ordinal[0].length) : rawName;
    const id = `${code}-${sectionIndex}`;
    const label = `${grade} · ${name}`;
    const students = Array.from({ length: 10 }, (_, seat) => {
      const given = givenNames[index % givenNames.length];
      const family = familyNames[(index * 7 + Math.floor(index / givenNames.length)) % familyNames.length];
      index += 1;
      const studentCode = `MUE-${code}-${String(index).padStart(3, '0')}`;
      const isEntry = seat < entries;
      const isLate = isEntry && seat >= entries - late;
      return {
        code: studentCode,
        name: `${given} ${family}`,
        initials: given[0] + family[0],
        grade, sectionId: id, sectionLabel: label,
        status: isLate ? 'late' : isEntry ? 'on-time' : excused && seat === 9 ? 'excused' : 'pending',
        time: isLate ? cutoff + 48 + offset : isEntry ? cutoff - 960 + seat * 71 + offset : null,
        method: seat % 5 === 0 ? 'Manual' : 'QR',
      };
    });
    return { id, grade, label, students };
  });
  return { open: true, sections, cutoff };
}

function makeSample() {
  return {
    morning: makeShift('M', 8 * 3600, [
      { grade: '5.° Grado', rawName: 'A', entries: 9, late: 1, offset: 13 },
      { grade: '6.° Grado', rawName: '6.° A', entries: 10, late: 1, offset: 77 },
      { grade: '6.° Grado', rawName: 'B', entries: 7, offset: 32 },
    ]),
    afternoon: makeShift('T', 13 * 3600, Array.from({ length: 30 }, (_, index) => ({
      grade: `${1 + Math.floor(index / 6)}.° Grado`,
      rawName: 'ABCDEF'[index % 6],
      entries: 7 + index % 3,
      late: index % 4 === 0 ? 1 : 0,
      offset: index * 3,
      excused: index % 2 === 0,
    }))),
  };
}

let sample = makeSample();
const state = { shift: 'morning', status: 'entries', scope: null, matches: [], highlight: 0, preview: null };
let clockStart = performance.now();
const currentShift = () => sample[state.shift];
const students = () => currentShift().sections.flatMap((section) => section.students);
const clock = () => currentShift().cutoff + 207 + Math.floor((performance.now() - clockStart) / 1000);
const isEntry = (student) => student.time !== null;

function countsFor(items) {
  const counts = { entries: 0, pending: 0, late: 0, excused: 0, 'on-time': 0 };
  for (const item of items) {
    counts[item.status] += 1;
    if (isEntry(item)) counts.entries += 1;
  }
  return counts;
}

function renderProgress() {
  const grouped = new Map();
  for (const section of currentShift().sections) {
    if (!grouped.has(section.grade)) grouped.set(section.grade, []);
    grouped.get(section.grade).push(section);
  }
  progress.innerHTML = [...grouped].map(([grade, sections]) => {
    const group = sections.flatMap((section) => section.students);
    return `<section class="grade">
      <h3><button class="grade-button" type="button" data-scope="grade" data-value="${grade}" aria-controls="arrivals-list">
        <span class="section-heading"><span>${grade}</span><span class="mono">${countsFor(group).entries}/${group.length}</span></span>
      </button></h3>
      ${sections.map((section) => {
        const counts = countsFor(section.students);
        return `<button class="section-button" type="button" data-scope="section" data-value="${section.id}" aria-controls="arrivals-list">
          <span class="section-heading"><span>${section.label}</span><span class="mono">${counts.entries}/${section.students.length}</span></span>
          <span class="tick-strip" aria-hidden="true">${statusOrder.map((status) => `<span class="tick ${status}"></span>`.repeat(counts[status])).join('')}</span>
          <span class="section-detail">${statusOrder.filter((status) => counts[status]).map((status) => `${statusLabels[status]} ${counts[status]}`).join(' · ')}</span>
        </button>`;
      }).join('')}
    </section>`;
  }).join('');
  byId('excused-legend').hidden = countsFor(students()).excused === 0;
}

function identity(student) {
  return `<div class="identity"><span class="student-avatar" aria-hidden="true">${student.initials}</span>
    <div class="student-info"><p class="student-name">${student.name}</p>
      <p class="student-meta">${student.sectionLabel}${isEntry(student) ? ` · ${student.method}` : ''}</p>
    </div></div>`;
}

function result(student) {
  if (student.status === 'pending' && currentShift().open) {
    return `<button class="button glass-control" type="button" data-register="${student.code}" aria-label="Registrar ingreso de ${student.name}">Registrar</button>`;
  }
  const arrival = isEntry(student) ? `<time class="arrival-time" datetime="${formatTime(student.time)}">${formatTime(student.time)}</time>` : '';
  return `<div class="arrival-result">${arrival}<span class="punctuality ${student.status}">${statusLabels[student.status]}</span></div>`;
}

function renderArrivals() {
  const all = students();
  const scope = state.scope;
  const selected = !scope ? all : all.filter((student) => (
    scope.kind === 'grade' ? student.grade === scope.value : student.sectionId === scope.value
  ));
  const counts = countsFor(selected);
  progress.querySelectorAll('[data-scope]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.scope === scope?.kind && button.dataset.value === scope.value));
  });
  const label = !scope || scope.kind === 'grade' ? scope?.value : currentShift().sections.find(({ id }) => id === scope.value)?.label;
  byId('clear-scope').hidden = !label;
  byId('scope-label').textContent = label || '';
  byId('clear-scope').setAttribute('aria-label', `Quitar filtro de ${label || ''}`);
  byId('arrivals-summary').innerHTML = `<strong class="mono">${counts.entries}/${selected.length}</strong> · Ingresos del padrón seleccionado`;
  for (const button of statusButtons) {
    const status = button.dataset.status;
    button.setAttribute('aria-pressed', String(status === state.status));
    button.querySelector('.mono').textContent = counts[status];
  }

  const ordered = state.status === 'entries' || state.status === 'late';
  const rows = selected.filter((student) => state.status === 'entries' ? isEntry(student) : student.status === state.status)
    .sort((left, right) => ordered ? right.time - left.time : comparer.compare(left.name, right.name));
  arrivals.innerHTML = rows.length ? `<ul>${rows.map((student) => (
    `<li class="arrival-row">${identity(student)}${result(student)}</li>`
  )).join('')}</ul>` : '<p class="empty-state" role="status">Sin registros para esta selección.</p>';
  arrivals.scrollTop = 0;
  byId('arrival-order').textContent = ordered ? 'Ingresos más recientes primero' : 'Estudiantes por nombre';
}

function highlightMatch(index, announce = false) {
  state.highlight = index;
  results.querySelectorAll('[data-match]').forEach((row) => row.classList.toggle('is-highlighted', Number(row.dataset.match) === index));
  if (announce && state.matches[index]) byId('search-announcement').textContent = state.matches[index].name;
}

function renderSearch() {
  const query = fold(search.value.trim());
  const terms = query.split(/\s+/);
  byId('clear-search').hidden = !search.value;
  byId('search-keys').hidden = Boolean(search.value);
  results.hidden = !query;
  state.matches = query ? students().filter((student) => {
    const label = fold(`${student.name} ${student.code} ${student.sectionLabel}`);
    return terms.every((term) => label.includes(term));
  }).sort((left, right) => Number(isEntry(left)) - Number(isEntry(right)) || comparer.compare(left.name, right.name)).slice(0, 5) : [];
  results.innerHTML = state.matches.length
    ? `<ul aria-label="Coincidencias">${state.matches.map((student, index) => (
      `<li class="search-match" data-match="${index}">${identity(student)}${result(student)}</li>`
    )).join('')}</ul>`
    : '<p class="empty-state" role="status">Sin coincidencias en este turno.</p>';
  highlightMatch(0);
}

function setCamera(open) {
  byId('camera-panel').hidden = !open;
  byId('camera-toggle').setAttribute('aria-expanded', String(open));
  byId('camera-label').textContent = open ? 'Ocultar cámara' : 'Usar cámara';
  byId('camera-message').textContent = '';
}

function setNotice(message) {
  byId('notice').textContent = message;
  byId('notice').hidden = !message;
}

function tick() {
  const time = formatTime(clock());
  byId('server-clock').textContent = time;
  byId('server-clock').dateTime = time;
  if (!state.preview) return;
  const seconds = Math.max(0, Math.ceil((state.preview.until - performance.now()) / 1000));
  byId('verification-countdown').textContent = `00:${String(seconds).padStart(2, '0')}`;
  byId('verification-progress').style.inlineSize = `${(seconds / 30) * 100}%`;
  if (!seconds) {
    endPreview(true);
    setNotice('La ficha de muestra venció. Vuelve a seleccionar al estudiante.');
  }
}

function showPreview(student) {
  if (!student || student.status !== 'pending' || !currentShift().open) return;
  state.preview = { student, until: performance.now() + 30_000 };
  byId('verification-title').textContent = student.name;
  byId('verification-initials').textContent = student.initials;
  byId('verification-section').textContent = student.sectionLabel;
  byId('verification-code').textContent = student.code;
  byId('quick-search').hidden = true;
  byId('verification').hidden = false;
  setNotice('');
  tick();
  byId('confirm-entry').focus();
}

function endPreview(restoreFocus = false) {
  state.preview = null;
  byId('verification').hidden = true;
  byId('quick-search').hidden = false;
  if (restoreFocus) search.focus();
}

function renderTurn() {
  const open = currentShift().open;
  for (const button of shiftButtons) button.setAttribute('aria-pressed', String(button.dataset.shift === state.shift));
  byId('shift-state').classList.toggle('is-closed', !open);
  byId('shift-state-label').textContent = open ? 'Turno abierto' : 'Turno cerrado';
  byId('shift-action-label').textContent = open ? 'Cerrar turno' : 'Reabrir turno';
  byId('camera-toggle').disabled = !open;
  byId('pending-label').textContent = open ? 'Faltan llegar' : 'Sin ingreso';
  renderProgress();
  renderArrivals();
  renderSearch();
  tick();
}

function resetView() {
  state.scope = null;
  state.status = 'entries';
  clockStart = performance.now();
  search.value = '';
  progress.scrollTop = 0;
  endPreview();
  setCamera(false);
  setNotice('');
  renderTurn();
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { shift, scope, value, status, register } = button.dataset;
  if (shift && shift !== state.shift) {
    state.shift = shift;
    resetView();
  } else if (scope) {
    const unchanged = state.scope?.kind === scope && state.scope.value === value;
    state.scope = unchanged ? null : { kind: scope, value };
    renderArrivals();
  } else if (status) {
    state.status = status;
    renderArrivals();
  } else if (register) {
    showPreview(students().find((student) => student.code === register));
  }
});

byId('clear-scope').addEventListener('click', () => {
  const previous = progress.querySelector('[aria-pressed="true"]');
  state.scope = null;
  renderArrivals();
  previous?.focus();
});
byId('clear-search').addEventListener('click', () => {
  search.value = '';
  renderSearch();
  search.focus();
});
byId('reset-sample').addEventListener('click', () => {
  sample = makeSample();
  resetView();
});
byId('camera-toggle').addEventListener('click', () => setCamera(byId('camera-panel').hidden));
byId('simulate-scan').addEventListener('click', () => {
  const next = students().find(({ status }) => status === 'pending');
  if (next) showPreview(next);
  else byId('camera-message').textContent = 'Todos los estudiantes de la muestra ya fueron atendidos.';
});
byId('shift-action').addEventListener('click', () => {
  if (currentShift().open) {
    dialog.returnValue = '';
    dialog.showModal();
  } else {
    currentShift().open = true;
    renderTurn();
  }
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'close') return;
  currentShift().open = false;
  endPreview();
  setCamera(false);
  renderTurn();
});
byId('cancel-verification').addEventListener('click', () => endPreview(true));
byId('confirm-entry').addEventListener('click', () => {
  if (!state.preview || !currentShift().open) return;
  if (performance.now() >= state.preview.until) {
    tick();
    return;
  }
  const { student } = state.preview;
  student.time = clock();
  student.status = student.time >= currentShift().cutoff ? 'late' : 'on-time';
  student.method = 'Manual';
  endPreview(true);
  search.value = '';
  setNotice(`${student.name} · Ingreso de muestra confirmado a las ${formatTime(student.time)}.`);
  renderTurn();
});

search.addEventListener('input', renderSearch);
results.addEventListener('pointerover', (event) => {
  const row = event.target.closest('[data-match]');
  if (row) highlightMatch(Number(row.dataset.match));
});
search.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    search.value = '';
    renderSearch();
  } else if (state.matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    highlightMatch((state.highlight + direction + state.matches.length) % state.matches.length, true);
  } else if (event.key === 'Enter') {
    showPreview(state.matches[state.highlight]);
  }
});

document.addEventListener('keydown', (event) => {
  if (dialog.open) return;
  if (state.preview && event.key === 'Escape') {
    endPreview(true);
    return;
  }
  const inputFocused = event.target.matches('input, textarea, select, [contenteditable="true"]');
  if (!state.preview && !event.ctrlKey && !event.metaKey && (event.key === 'F2' || (event.key === '/' && !inputFocused))) {
    event.preventDefault();
    search.focus();
  }
});

for (const surface of surfaces) {
  surface.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const bounds = surface.getBoundingClientRect();
    surface.style.setProperty('--mx', `${event.clientX - bounds.left}px`);
    surface.style.setProperty('--my', `${event.clientY - bounds.top}px`);
  });
}

renderTurn();
window.setInterval(tick, 1000);
