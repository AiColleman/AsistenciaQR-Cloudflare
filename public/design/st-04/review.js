(function () {
  'use strict';
  const model = globalThis.ST04Calendar;
  const $ = selector => document.querySelector(selector);
  const grid = $('#calendar-grid');
  const panel = $('#day-panel');
  const workspace = $('#calendar-workspace');
  const level = $('#level');
  const scope = $('#change-context');
  const changeType = $('#change-type');
  const reason = $('#change-reason');
  const notice = $('#notice');
  const previewDialog = $('#preview-dialog');
  const referenceDate = '2026-11-05';
  const lowerDate = '2026-01-01';
  const upperDate = '2026-12-31';
  const contextNames = { gate: 'Puerta', classroom: 'Aula' };
  const format = options => new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' });
  const fullDate = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = format({ day: 'numeric', month: 'short' });
  const monthFormat = format({ month: 'long', year: 'numeric' });
  const excludedStates = ['loading', 'server', 'offline', 'session', 'permission'];
  const blockingStates = [...excludedStates, 'invalid', 'overlap', 'conflict'];
  let month = 10;
  let first = null;
  let last = null;
  let pending = false;
  let hoverDate = null;
  let mode = 'day';
  let focusedDate = referenceDate;
  let snapshot = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function dateText(value, formatter = shortDate) { return formatter.format(model.parseDate(value)); }
  function rangeLabel() { return first === last ? dateText(first, fullDate) : dateText(first) + ' — ' + dateText(last); }
  function blocked() { return blockingStates.includes($('#scenario').value); }
  function announce(text) { $('#calendar-announcement').textContent = text; }
  function rowsForDraft() { return first ? model.preview(first, last, level.value, scope.value, changeType.value) : []; }
  function summarize(rows, stage, context) {
    const counts = new Map();
    rows.forEach(row => counts.set(row[stage][context], (counts.get(row[stage][context]) || 0) + 1));
    return [...counts].map(([label, count]) => rows.length === 1 ? label : count + ' · ' + label.toLowerCase()).join(' / ');
  }
  function showNotice(title, detail) {
    notice.replaceChildren(el('strong', '', title), el('p', '', detail));
    notice.hidden = false;
  }

  function closePanel(restoreFocus = false) {
    panel.hidden = true;
    workspace.classList.remove('panel-open');
    paintSelection();
    if (restoreFocus) {
      const target = grid.querySelector('[data-date="' + focusedDate + '"]');
      if (target) target.focus();
      else $('#show-selection').focus();
    }
  }
  function openPanel(moveFocus = true) {
    if (!first || pending || blocked()) return;
    panel.hidden = false;
    workspace.classList.add('panel-open');
    updatePanel();
    paintSelection();
    if (moveFocus) $('#selected-title').focus({ preventScroll: true });
  }
  function clearSelection() {
    first = null;
    last = null;
    pending = false;
    hoverDate = null;
    reason.value = '';
    snapshot = null;
    closePanel();
    paintSelection();
    announce('Selección eliminada.');
  }
  function setMode(value) {
    mode = value;
    clearSelection();
    $('#mode-day').setAttribute('aria-pressed', String(mode === 'day'));
    $('#mode-range').setAttribute('aria-pressed', String(mode === 'range'));
    paintSelection();
  }
  function chooseDate(value) {
    if (blocked() || value < lowerDate || value > upperDate) return;
    focusedDate = value;
    reason.value = '';
    snapshot = null;
    if (mode === 'range' && !pending) {
      first = value;
      last = value;
      pending = true;
      hoverDate = null;
      closePanel();
    } else {
      const dates = mode === 'range' ? [first, value].sort() : [value, value];
      [first, last] = dates;
      pending = false;
      hoverDate = null;
      openPanel();
    }
    paintSelection();
    announce(pending ? 'Inicio: ' + dateText(first) + '. Selecciona la fecha final.' : rangeLabel() + ' seleccionado.');
  }
  function eventDescription(value) {
    const state = model.conditions(value, level.value);
    if (state.gate === 'Feriado' && state.classroom === 'Feriado') return ['Feriado', 'holiday'];
    if (state.classroom === 'Suspendido') return ['Aula suspendida', 'suspension'];
    if (state.gate === 'Suspendido') return ['Puerta suspendida', 'suspension'];
    return null;
  }

  function renderCalendar(focusTarget) {
    const monthStart = '2026-' + String(month + 1).padStart(2, '0') + '-01';
    const offset = (model.parseDate(monthStart).getUTCDay() + 6) % 7;
    const start = model.offset(monthStart, -offset);
    $('#month-title').textContent = monthFormat.format(model.parseDate(monthStart));
    $('#previous-month').disabled = month === 0;
    $('#next-month').disabled = month === 11;
    if (focusedDate.slice(0, 7) !== monthStart.slice(0, 7)) focusedDate = monthStart;
    if (focusTarget) focusedDate = focusTarget;
    grid.replaceChildren();
    grid.setAttribute('aria-label', 'Calendario de ejemplo, ' + $('#month-title').textContent);
    for (let index = 0; index < 42; index += 1) {
      const value = model.offset(start, index);
      const date = model.parseDate(value);
      const button = el('button', 'day-cell');
      button.type = 'button';
      button.dataset.date = value;
      button.tabIndex = value === focusedDate ? 0 : -1;
      button.disabled = value < lowerDate || value > upperDate;
      const adjacent = date.getUTCMonth() !== month;
      if (adjacent) button.classList.add('adjacent');
      if (date.getUTCDay() === 0 || date.getUTCDay() === 6) button.classList.add('weekend');
      if (value === referenceDate) button.classList.add('reference-date');
      const top = el('span', 'day-top');
      top.append(el('span', 'day-number', String(date.getUTCDate())), el('span', 'day-edge'));
      const description = el('span', 'day-description');
      const event = eventDescription(value);
      if (event) description.append(el('span', 'event-label ' + event[1], event[0]));
      else if (adjacent) description.textContent = format({ month: 'short' }).format(date);
      else if (value === referenceDate) description.textContent = 'Referencia';
      else if (date.getUTCDay() === 0 || date.getUTCDay() === 6) description.textContent = 'Sin jornada';
      else description.textContent = 'Lectivo';
      button.append(top, description);
      button.addEventListener('click', () => {
        if (adjacent) {
          month = date.getUTCMonth();
          renderCalendar(value);
        }
        chooseDate(value);
      });
      button.addEventListener('mouseenter', () => {
        if (pending) { hoverDate = value; paintSelection(); }
      });
      button.addEventListener('focus', () => {
        focusedDate = value;
        grid.querySelectorAll('[data-date]').forEach(cell => { cell.tabIndex = cell === button ? 0 : -1; });
      });
      button.addEventListener('keydown', event => onDateKey(event, value));
      grid.append(button);
    }
    paintSelection();
    if (focusTarget) grid.querySelector('[data-date="' + focusTarget + '"]')?.focus({ preventScroll: true });
  }

  function paintSelection() {
    let start = first;
    let end = last;
    if (pending && hoverDate) [start, end] = [first, hoverDate].sort();
    const affected = new Set(!panel.hidden && !pending ? rowsForDraft().filter(row => row.changed.length).map(row => row.date) : []);
    grid.querySelectorAll('[data-date]').forEach(button => {
      const value = button.dataset.date;
      const selected = Boolean(start && value >= start && value <= end);
      button.classList.toggle('is-selected', selected);
      button.classList.toggle('range-start', selected && value === start);
      button.classList.toggle('range-end', selected && value === end);
      button.classList.toggle('range-hover', selected && pending && value !== first);
      button.classList.toggle('is-affected', affected.has(value));
      button.setAttribute('aria-pressed', String(selected && !pending));
      const state = model.conditions(value, level.value);
      button.setAttribute('aria-label', dateText(value, fullDate) + '. Puerta: ' + state.gate + '. Aula: ' + state.classroom + '. Datos de ejemplo.' + (affected.has(value) ? ' Afectado por la propuesta.' : ''));
      button.querySelector('.day-edge').textContent = selected ? (start === end ? 'Elegido' : value === start ? 'Inicio' : value === end ? 'Fin' : '') : '';
    });
    $('#selection-help').textContent = mode === 'day' ? 'Selecciona una fecha para ver puerta y aula.' : pending ? 'Ahora elige el final del intervalo. Puedes cambiar de mes.' : 'Elige el inicio y después el final del intervalo.';
    $('#selection-bar').hidden = !first;
    if (first) {
      $('#selection-label').textContent = pending ? 'Inicio: ' + dateText(first) : rangeLabel();
      const count = model.interval(first, last).length;
      $('#selection-count').textContent = pending ? 'Falta seleccionar la fecha final.' : count + (count === 1 ? ' día seleccionado' : ' días seleccionados') + ' · ' + level.options[level.selectedIndex].text;
    }
    $('#show-selection').disabled = pending || blocked();
  }

  function updatePanel() {
    if (!first || pending) return;
    const rows = rowsForDraft();
    $('#selected-title').textContent = first === last ? dateText(first) : rangeLabel();
    $('#selection-description').textContent = rows.length + (rows.length === 1 ? ' día · ' : ' días · ') + level.options[level.selectedIndex].text;
    const conditions = $('#current-conditions');
    conditions.replaceChildren();
    for (const context of ['gate', 'classroom']) {
      const row = el('div', 'context-row');
      row.append(el('strong', '', contextNames[context]), el('span', '', summarize(rows, 'before', context)));
      conditions.append(row);
    }
    updateImpact();
  }
  function updateImpact() {
    if (!first || pending) return;
    const rows = rowsForDraft();
    const changed = rows.filter(row => row.changed.length);
    const mini = $('#impact-mini');
    mini.replaceChildren(el('strong', '', changed.length ? changed.length + (changed.length === 1 ? ' fecha cambiaría' : ' fechas cambiarían') : 'Sin cambios en este intervalo'));
    for (const context of ['gate', 'classroom']) {
      const count = rows.filter(row => row.changed.includes(context)).length;
      mini.append(el('span', '', contextNames[context] + ': ' + (count ? count + (count === 1 ? ' día afectado' : ' días afectados') : 'sin cambios')));
    }
    const warning = $('#draft-warning');
    warning.hidden = first >= referenceDate && $('#scenario').value !== 'retroactive';
    warning.textContent = 'Incluye una fecha anterior a la referencia del ejemplo. En el sistema real requiere revisión y conciliación del historial.';
    $('#preview-button').disabled = changed.length === 0 || blocked();
    paintSelection();
  }

  function setMonth(nextMonth, focusTarget) {
    if (nextMonth < 0 || nextMonth > 11) return;
    month = nextMonth;
    hoverDate = null;
    closePanel();
    renderCalendar(focusTarget);
    announce($('#month-title').textContent);
    if (typeof grid.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      grid.animate([{ opacity: .7, transform: 'translateX(6px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 180, easing: 'ease-out' });
    }
  }
  function onDateKey(event, value) {
    const shifts = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next;
    if (event.key in shifts) next = model.offset(value, shifts[event.key]);
    else if (event.key === 'Home') next = model.offset(value, -((model.parseDate(value).getUTCDay() + 6) % 7));
    else if (event.key === 'End') next = model.offset(value, 6 - ((model.parseDate(value).getUTCDay() + 6) % 7));
    else if (event.key === 'Escape') { closePanel(true); return; }
    else return;
    event.preventDefault();
    if (next < lowerDate || next > upperDate) return;
    if (model.parseDate(next).getUTCMonth() !== month) setMonth(model.parseDate(next).getUTCMonth(), next);
    else grid.querySelector('[data-date="' + next + '"]')?.focus();
  }

  function activateTab(name, moveFocus = false) {
    ['calendar', 'schedules', 'exemptions'].forEach(tabName => {
      const active = tabName === name;
      const tab = $('#tab-' + tabName);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      $('#panel-' + tabName).hidden = !active;
      if (active && moveFocus) tab.focus();
    });
  }
  const tabNames = ['calendar', 'schedules', 'exemptions'];
  tabNames.forEach((name, index) => {
    const tab = $('#tab-' + name);
    tab.addEventListener('click', () => activateTab(name));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % 3;
      else if (event.key === 'ArrowLeft') next = (index + 2) % 3;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = 2;
      else return;
      event.preventDefault();
      activateTab(tabNames[next], true);
    });
  });

  $('#mode-day').addEventListener('click', () => setMode('day'));
  $('#mode-range').addEventListener('click', () => setMode('range'));
  $('#previous-month').addEventListener('click', () => setMonth(month - 1));
  $('#next-month').addEventListener('click', () => setMonth(month + 1));
  grid.addEventListener('mouseleave', () => { hoverDate = null; paintSelection(); });
  $('#close-panel').addEventListener('click', () => closePanel(true));
  $('#clear-selection').addEventListener('click', () => { clearSelection(); $('#mode-' + (mode === 'day' ? 'day' : 'range')).focus(); });
  $('#show-selection').addEventListener('click', () => openPanel());
  level.addEventListener('change', () => {
    clearSelection();
    document.querySelectorAll('[data-level-label]').forEach(node => { node.textContent = level.options[level.selectedIndex].text; });
    renderCalendar();
    announce(level.options[level.selectedIndex].text + '. Selección anterior eliminada.');
  });
  scope.addEventListener('change', updateImpact);
  changeType.addEventListener('change', updateImpact);
  $('#new-exception').addEventListener('click', () => {
    activateTab('calendar');
    setMode('range');
    $('#selection-help').focus({ preventScroll: true });
    announce('Selecciona el inicio y el final del intervalo en el calendario.');
    grid.querySelector('[data-date="' + focusedDate + '"]')?.focus();
  });

  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.open === 'jump-dialog') $('#jump-date').value = focusedDate;
    document.getElementById(button.dataset.open).showModal();
  }));
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
  $('#jump-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = $('#jump-date').value;
    if (!$('#jump-form').reportValidity() || value < lowerDate || value > upperDate) return;
    document.getElementById('jump-dialog').close();
    setMonth(model.parseDate(value).getUTCMonth(), value);
  });

  $('#change-form').addEventListener('submit', event => {
    event.preventDefault();
    reason.setCustomValidity(reason.value.trim() ? '' : 'Escribe un motivo para revisar el ejemplo.');
    if (!$('#change-form').reportValidity() || pending || blocked()) return;
    const rows = rowsForDraft();
    if (!rows.some(row => row.changed.length)) return;
    snapshot = { rows, first, last, scope: scope.value, level: level.value, reason: reason.value.trim() };
    $('#preview-subtitle').textContent = rangeLabel() + ' · Ejemplo';
    $('#preview-scope').textContent = scope.options[scope.selectedIndex].text;
    $('#preview-level').textContent = level.options[level.selectedIndex].text;
    $('#preview-reason').textContent = snapshot.reason;
    const comparison = $('#comparison');
    const header = el('div', 'comparison-head');
    header.append(el('span', '', 'Contexto'), el('span', '', 'Antes'), el('span', '', 'Propuesta'));
    comparison.replaceChildren(header);
    for (const context of ['gate', 'classroom']) {
      const row = el('div', 'comparison-row');
      const proposed = el('div', '', summarize(rows, 'after', context));
      const changed = rows.filter(item => item.changed.includes(context)).length;
      proposed.append(el('small', '', changed ? changed + (changed === 1 ? ' fecha cambiaría' : ' fechas cambiarían') : 'Se conserva'));
      row.append(el('strong', '', contextNames[context]), el('div', '', summarize(rows, 'before', context)), proposed);
      comparison.append(row);
    }
    const breakdown = $('#preview-dates');
    breakdown.replaceChildren();
    rows.forEach(row => {
      const entry = el('div', 'date-change');
      const changes = el('div');
      for (const context of ['gate', 'classroom']) {
        changes.append(el('p', '', contextNames[context] + ': ' + row.before[context] + (row.changed.includes(context) ? ' → ' + row.after[context] : ' · Sin cambios')));
      }
      entry.append(el('strong', '', dateText(row.date)), changes);
      breakdown.append(entry);
    });
    previewDialog.showModal();
  });
  reason.addEventListener('input', () => reason.setCustomValidity(''));
  $('#back-to-draft').addEventListener('click', () => { previewDialog.close(); reason.focus(); });
  $('#confirm-example').addEventListener('click', () => {
    if (!snapshot || blocked()) return;
    previewDialog.close();
    showNotice('Confirmación de ejemplo', 'Revisaste ' + snapshot.rows.length + (snapshot.rows.length === 1 ? ' fecha. ' : ' fechas. ') + 'No se guardaron cambios reales; el calendario original se conserva.');
    snapshot = null;
    notice.tabIndex = -1;
    notice.focus({ preventScroll: false });
  });

  const states = {
    loading: ['Cargando calendario', 'Espera mientras se consulta la información.'],
    empty: ['Sin configuración real', 'El calendario visible es un ejemplo. Los horarios de este turno están sin configurar.'],
    invalid: ['Revisa el horario', 'La apertura no puede ser posterior al cierre. Corrige la configuración antes de continuar.'],
    retroactive: ['Revisión retroactiva', 'Revisa la fecha y el impacto. El historial se conserva y requiere conciliación en el sistema real.'],
    overlap: ['Excepciones en conflicto', 'Hay condiciones contradictorias con igual precedencia. Revisa su alcance.'],
    server: ['No se pudo cargar la información', 'Intenta nuevamente cuando el servicio esté disponible.'],
    offline: ['Sin conexión', 'Comprueba tu conexión antes de volver a intentar.'],
    session: ['Tu sesión ha vencido', 'Inicia sesión nuevamente para continuar.'],
    permission: ['No tienes permiso para esta acción', 'Solicita acceso a la administración del colegio.'],
    conflict: ['La configuración cambió', 'Revisa la versión más reciente antes de confirmar.'],
    success: ['Confirmación de ejemplo', 'No se guardaron cambios reales.']
  };
  $('#scenario').addEventListener('change', event => {
    const state = event.target.value;
    notice.hidden = !states[state];
    if (states[state]) showNotice(...states[state]);
    $('#content-area').hidden = excludedStates.includes(state);
    $('#new-exception').disabled = blocked();
    if (blocked()) { closePanel(); snapshot = null; }
    if (!panel.hidden) updateImpact();
    paintSelection();
  });

  renderCalendar();
}());
