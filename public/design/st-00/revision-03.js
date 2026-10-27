/* ST-00 design fixtures only. No authentication, requests or persistence. */
(() => {
  const profiles = {
    ADMIN: { label: 'Administrador', contexts: ['primary', 'secondary'], gate: true, classroom: true, tutor: false },
    TEACHER: { label: 'Docente', contexts: ['primary'], gate: false, classroom: true, tutor: true },
    CONTROL_STAFF: { label: 'Personal de control', contexts: ['primary', 'secondary'], gate: true, classroom: false, tutor: false },
    GUARDIAN: { label: 'Apoderado', contexts: ['secondary'], gate: false, classroom: false, tutor: false }
  };
  const contexts = {
    primary: { id: 'primary', label: '4.° B · Primaria', shift: 'Mañana', student: 'Estudiante ficticio A' },
    secondary: { id: 'secondary', label: '3.° A · Secundaria', shift: 'Tarde', student: 'Estudiante ficticio B' }
  };
  const menu = {
    resumen: ['Resumen', '◫'], secciones: ['Mis secciones', '▤'], puerta: ['Puerta', '↳'], aula: ['Aula', '▦'],
    supervision: ['Supervisión', '◉'], comunidad: ['Comunidad educativa', '♧'], reportes: ['Reportes', '▥'],
    administracion: ['Administración', '⚙'], solicitudes: ['Solicitudes', '▱'], tutoria: ['Tutoría de sección', '◇'],
    operaciones: ['Mis operaciones', '≡'], estudiantes: ['Mis estudiantes', '♧'], hoy: ['Hoy', '◷'],
    calendario: ['Calendario', '▦'], historial: ['Historial', '≡'], perfil: ['Perfil y contactos', '○']
  };
  const messages = {
    loading: { title: 'Estamos preparando tu contexto', text: 'La información todavía está cargando. No se muestran cifras ni asistencias hasta recibir una respuesta.', symbol: '◷' },
    empty: { title: 'Todavía no hay un contexto asignado', text: 'Cuando exista una asignación vigente, aparecerá aquí. Consulta con la administración si esperabas ver una sección.', symbol: '◇' },
    'field-error': { title: 'Revisa la fecha del contexto', text: 'Selecciona una fecha válida antes de continuar. Tu selección de sección se conserva.', symbol: '!' },
    unavailable: { title: 'No pudimos cargar la información', text: 'El servicio no está disponible. Puedes volver a intentarlo; este error no significa que no haya asistencias.', symbol: '!' },
    offline: { title: 'No hay conexión', text: 'Vuelve a conectarte antes de realizar una operación. No se anuncian registros guardados ni se envían acciones pendientes desde esta propuesta.', symbol: '↯' },
    expired: { title: 'Tu sesión ha expirado', text: 'Para proteger la información, el contenido dejó de mostrarse. En la aplicación real tendrás que volver a iniciar sesión.', symbol: '◷' },
    forbidden: { title: 'Este contexto no está disponible', text: 'No tienes permiso para ver este contexto. Regresa a un ámbito autorizado o consulta con la administración.', symbol: '⊘' },
    success: { title: 'Confirmación recibida · ejemplo visual', text: 'Este es el estilo de una confirmación. La propuesta no guardó ningún registro; en la aplicación solo se mostrará después de la respuesta real del servidor.', symbol: '✓' },
    conflict: { title: 'La información cambió', text: 'Otra operación actualizó esta información. Revisa la versión vigente antes de confirmar; no se sobrescribe ningún registro.', symbol: '↻' }
  };


  const iconPaths = {
    resumen: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    secciones: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    puerta: '<path d="M4 21h16M7 21V3h10v18M13 12h1"/>',
    aula: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 21l4-5 4 5M7 8h10M7 12h6"/>',
    supervision: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    comunidad: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-3-5"/>',
    reportes: '<path d="M4 3v18h17M8 16v-5M13 16V7M18 16v-8"/>',
    administracion: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
    solicitudes: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    tutoria: '<path d="m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7Z"/><path d="m8 12 3 3 5-6"/>',
    operaciones: '<path d="M9 6h11M9 12h11M9 18h11M3 6h1M3 12h1M3 18h1"/>',
    hoy: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2"/>',
    perfil: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    empty: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 15h8"/>',
    warning: '<path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 17h.01"/>',
    offline: '<path d="M2 8a16 16 0 0 1 6-3M12 4a16 16 0 0 1 10 4M5 12a11 11 0 0 1 6-3M16 10a11 11 0 0 1 3 2M8 16a6 6 0 0 1 8 0M12 20h.01M3 3l18 18"/>',
    forbidden: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
    success: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    conflict: '<path d="M20 7a9 9 0 0 0-15-2L2 8m0-5v5h5M4 17a9 9 0 0 0 15 2l3-3m0 5v-5h-5"/>',
    arrow: '<path d="M7 17 17 7M7 7h10v10"/>'
  };
  function icon(name) {
    const aliases = { estudiantes: 'comunidad', historial: 'operaciones', loading: 'hoy', expired: 'hoy', 'field-error': 'warning', unavailable: 'warning' };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[aliases[name] || name] || iconPaths.warning}</svg>`;
  }

  function createState(role = 'TEACHER') {
    const profile = profiles[role] || profiles.TEACHER;
    return { role: profiles[role] ? role : 'TEACHER', section: profile.contexts[0], date: '2026-10-20',
      page: role === 'ADMIN' ? 'resumen' : role === 'GUARDIAN' ? 'estudiantes' : role === 'CONTROL_STAFF' ? 'puerta' : 'secciones',
      gateGrant: profile.gate, classGrant: profile.classroom, tutor: profile.tutor, status: 'ready' };
  }

  function navigation(state) {
    let ids;
    if (state.role === 'ADMIN') ids = ['resumen', 'puerta', 'aula', 'supervision', 'comunidad', 'reportes', 'administracion'];
    else if (state.role === 'GUARDIAN') ids = ['estudiantes', 'hoy', 'resumen', 'calendario', 'historial', 'perfil'];
    else {
      ids = state.role === 'TEACHER' ? ['secciones'] : ['operaciones'];
      if (state.gateGrant) ids.push('puerta');
      if (state.classGrant) ids.push('aula');
      ids.push('solicitudes');
      if (state.role === 'TEACHER' && state.tutor) ids.push('tutoria', 'reportes');
    }
    return ids.map((id) => ({ id, label: menu[id][0], symbol: menu[id][1] }));
  }

  function change(state, action) {
    const next = { ...state };
    if (action.type === 'role' && profiles[action.value]) {
      const reset = createState(action.value);
      return { ...reset, date: state.date, section: profiles[action.value].contexts.includes(state.section) ? state.section : reset.section };
    }
    if (action.type === 'section' && profiles[state.role].contexts.includes(action.value)) next.section = action.value;
    if (action.type === 'navigate' && navigation(state).some((item) => item.id === action.value)) next.page = action.value;
    if (['gateGrant', 'classGrant', 'tutor'].includes(action.type)) next[action.type] = Boolean(action.value);
    if (action.type === 'status' && (action.value === 'ready' || messages[action.value])) next.status = action.value;
    if (action.type === 'date') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(action.value)) { next.date = action.value; next.status = 'ready'; }
      else next.status = 'field-error';
    }
    if (!navigation(next).some((item) => item.id === next.page)) next.page = navigation(next)[0].id;
    return next;
  }

  function view(state) {
    const blocked = ['expired', 'forbidden'].includes(state.status);
    const noContext = blocked || state.status === 'empty';
    const available = profiles[state.role].contexts.map((id) => contexts[id]);
    return { blocked, message: messages[state.status],
      navigation: blocked ? [] : navigation(state), contexts: noContext ? [] : available,
      context: noContext ? null : contexts[state.section],
      rows: state.status === 'ready' ? [contexts[state.section]] : [] };
  }

  globalThis.ST00Design = { profiles, createState, change, view };
  if (typeof document === 'undefined') return;
  let state = createState();
  const element = (id) => document.getElementById(id);
  const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function render() {
    const current = view(state);
    const profile = profiles[state.role];
    const family = state.role === 'GUARDIAN';
    const teacher = state.role === 'TEACHER';
    const title = menu[state.page][0];
    element('role').value = state.role;
    element('status').value = state.status;
    element('active-role').textContent = profile.label + (teacher && state.tutor ? ' · Tutor de sección' : '');
    element('breadcrumb').textContent = title;
    element('page-title').textContent = title;
    element('page-description').textContent = family ? 'El día de tus estudiantes, con el contexto a la vista.' : 'Tu jornada empieza con una sección y un contexto claros.';
    element('tutor-option').hidden = !teacher;
    element('gate-option').hidden = !teacher;
    element('class-option').hidden = state.role !== 'CONTROL_STAFF';
    for (const key of ['tutor', 'gateGrant', 'classGrant']) element(key).checked = state[key];
    element('context-panel').hidden = !current.context || state.page === 'perfil';
    element('date').value = state.date;
    element('date').setAttribute('aria-invalid', String(state.status === 'field-error'));
    element('date-error').hidden = state.status !== 'field-error';
    element('section-field').hidden = state.page === 'puerta';
    element('shift-field').hidden = state.page !== 'puerta';
    element('shift').innerHTML = current.contexts.map((item) => `<option value="${item.id}">${item.id === 'primary' ? 'Primaria' : 'Secundaria'} · ${item.shift}</option>`).join('');
    element('shift').value = state.section;
    element('section-field').firstChild.textContent = family ? 'Estudiante' : 'Sección';
    element('section').innerHTML = current.contexts.map((item) => `<option value="${item.id}">${family ? item.student + ' · ' : ''}${item.label} · ${item.shift}</option>`).join('');
    element('section').value = state.section;
    element('context-note').textContent = state.page === 'puerta' ? 'Puerta usa jornada y turno; no exige un registro de aula.' : 'Tu selección se conserva al navegar.';
    element('navigation').innerHTML = current.blocked
      ? '<p class="muted">La navegación se recupera al volver a un contexto disponible.</p>'
      : current.navigation.map((item) => `<button class="nav-item" type="button" data-page="${item.id}" ${state.page === item.id ? 'aria-current="page"' : ''}><span class="nav-symbol" aria-hidden="true">${icon(item.id)}</span><span>${item.label}</span><span class="nav-tail">${icon('arrow')}</span></button>`).join('');
    element('view-content').setAttribute('aria-busy', String(state.status === 'loading'));
    if (current.message) {
      const message = current.message;
      element('view-content').innerHTML = `<section class="state-panel" data-status="${state.status}" aria-labelledby="state-title"><span class="state-symbol" aria-hidden="true">${icon(state.status)}</span><h2 id="state-title">${message.title}</h2><p>${message.text}</p>${state.status === 'expired' ? '<a class="button primary" href="/">Volver a la portada</a>' : '<button class="button primary" data-reset type="button">Volver al contexto de ejemplo</button>'}<small class="muted">Variante de diseño · no se realizó ninguna operación real</small></section>`;
      return;
    }
    const context = current.context;
    const scope = family ? 'Vínculo familiar de ejemplo' : teacher ? 'Sección asignada de ejemplo' : 'Ámbito institucional de ejemplo';
    const rule = family ? 'La consulta familiar no incluye padrones completos ni datos de otros estudiantes.'
      : state.role === 'ADMIN' ? 'El acceso administrativo no convierte al usuario en responsable del aula. La toma de control requiere una acción explícita.'
      : teacher && state.tutor ? 'La tutoría permite supervisar tu sección. No autoriza editar puerta ni registrar en paralelo una sesión de otro responsable.'
      : 'Cada operación necesita un permiso vigente para su ámbito. Solo el responsable actual registra o cierra aula.';
    const available = current.navigation.filter((item) => item.id !== state.page);
    const preferred = family ? 'hoy' : state.page === 'aula' ? 'secciones' : state.page === 'puerta' ? 'operaciones' : 'aula';
    const destination = available.find((item) => item.id === preferred) || available[0];
    const accessLabel = destination ? (destination.id === 'hoy' ? 'Ver jornada' : `Abrir ${destination.label.toLowerCase()}`) : '';
    const pageNote = state.page === 'secciones' || state.page === 'estudiantes' || state.page === 'resumen' || state.page === 'operaciones'
      ? 'Elige un acceso para explorar la estructura de trabajo.'
      : `Estás explorando la estructura de ${title.toLowerCase()}. Este módulo se implementará en su propia tarea.`;
    element('view-content').innerHTML = `
      <section class="workboard" aria-labelledby="workboard-title">
        <div class="workboard-heading"><div><h2 id="workboard-title">${family ? 'Su jornada, a la vista' : 'Tu espacio de trabajo'}</h2><p>${pageNote}</p></div><span class="sample-label">Ejemplo de contenido</span></div>
        <table class="workspace-table"><caption class="sr-only">Contexto ficticio disponible para explorar la navegación. No es un reporte de asistencia.</caption><thead><tr><th scope="col">${family ? 'Estudiante y sección' : 'Sección asignada'}</th><th scope="col">Jornada</th><th scope="col">Estado del aula</th><th scope="col"><span class="sr-only">Acceso de ejemplo</span></th></tr></thead><tbody>
          ${current.rows.map((item) => `<tr class="context-row"><td>${family ? '<small>' + item.student + '</small>' : ''}<strong>${item.label}</strong><small>Año escolar de ejemplo · 2026</small></td><td data-label="Jornada">${item.shift}</td><td data-label="Estado del aula"><span class="pill pending">${icon('hoy')} Pendiente</span><small>Sesión no iniciada</small></td><td class="row-action">${destination ? `<button class="button primary module-access" type="button" data-page="${destination.id}">${accessLabel} ${icon('arrow')}</button>` : ''}</td></tr>`).join('')}
        </tbody></table>
        <div class="workboard-footer"><p>${icon('hoy')} Una sesión no iniciada permanece pendiente. No genera ausencias.</p><button class="context-detail-toggle" type="button" data-context-detail aria-expanded="false" aria-controls="context-detail">Alcance de este perfil ${icon('arrow')}</button></div>
        <div id="context-detail" class="context-detail" hidden><h3>${scope}</h3><p>${rule}</p><small>Datos ficticios. La navegación de ejemplo no registra asistencia ni modifica permisos.</small></div>
      </section>
      <section class="work-notes" aria-label="Reglas de la jornada"><div><span class="note-icon">${icon('puerta')}</span><p><strong>Puerta</strong>Ingreso por fecha y turno, independiente del aula.</p></div><div><span class="note-icon">${icon('aula')}</span><p><strong>Aula</strong>Una sesión diaria por sección, con responsable único.</p></div></section>`;
  }

  for (const key of ['role', 'status', 'tutor', 'gateGrant', 'classGrant', 'date', 'section', 'shift']) {
    element(key).addEventListener('change', (event) => {
      state = change(state, { type: key === 'shift' ? 'section' : key, value: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
      render();
    });
  }
  element('navigation').addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    state = change(state, { type: 'navigate', value: button.dataset.page });
    render();
    closeMenu();
    element('main').focus();
  });
  element('view-content').addEventListener('click', (event) => {
    const pageButton = event.target.closest('[data-page]');
    if (pageButton) {
      state = change(state, { type: 'navigate', value: pageButton.dataset.page });
      render();
      closeMenu();
      element('main').focus();
      return;
    }
    const detailButton = event.target.closest('[data-context-detail]');
    if (detailButton) {
      const open = detailButton.getAttribute('aria-expanded') !== 'true';
      detailButton.setAttribute('aria-expanded', String(open));
      element('context-detail').hidden = !open;
      return;
    }
    if (!event.target.closest('[data-reset]')) return;
    state = change(state, { type: 'status', value: 'ready' });
    render();
    element('main').focus();
  });
  function closeMenu() {
    document.querySelector('.workspace').classList.remove('menu-open');
    element('menu-toggle').setAttribute('aria-expanded', 'false');
    element('menu-toggle').setAttribute('aria-label', 'Abrir navegación');
  }
  element('menu-toggle').addEventListener('click', () => {
    const open = document.querySelector('.workspace').classList.toggle('menu-open');
    element('menu-toggle').setAttribute('aria-expanded', String(open));
    element('menu-toggle').setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
    if (open) element('navigation').querySelector('button')?.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.querySelector('.workspace').classList.contains('menu-open')) {
      closeMenu();
      element('menu-toggle').focus();
    }
  });
  render();
})();
