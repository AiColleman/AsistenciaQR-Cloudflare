(function () {
  'use strict';

  // This unconnected screen starts without student records.
  const students = [];
  const byId = id => document.getElementById(id);
  const list = byId('studentList');
  const detail = byId('studentDetail');
  const dialog = byId('studentDialog');
  const search = byId('studentSearch');
  const dniSearch = byId('dniSearch');
  const shiftFilter = byId('shiftFilter');
  const statusFilter = byId('statusFilter');
  const previewState = { value: 'normal' };
  const notice = byId('notice');
  let selectedId = null;
  let opener = null;
  let draft = null;
  let temporaryPhoto = '';
  let noticeTimer;
  let nextId = 1;

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
  const fullName = student => `${student.givenNames} ${student.familyNames}`.trim();
  const currentStudent = () => students.find(student => student.id === selectedId);
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  const status = student => `<span class="status ${student.active ? 'status-active' : 'status-inactive'}">${student.active ? 'Activo' : 'Inactivo'}</span>`;
  const focusSelected = () => list.querySelector(`[data-student="${selectedId}"]`)?.focus();
  const portrait = student => student && student.photo
    ? `<span class="portrait"><img src="${escape(student.photo)}" alt="Fotografía seleccionada"></span>`
    : `<span class="portrait" aria-hidden="true">${icon('person')}</span>`;

  function showNotice(message) {
    window.clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.hidden = false;
    noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 5200);
  }

  function renderDetail(student) {
    if (!student) {
      detail.innerHTML = '<div class="detail-empty"><p>Selecciona un estudiante<br>para ver su información.</p></div>';
      return;
    }
    const documentText = student.documentNumber
      ? `${student.documentType || 'Documento'} · ${student.documentNumber}`
      : 'No registrado';
    detail.innerHTML = `
      <div class="detail-heading"><h3>Datos del estudiante</h3></div>
      <div class="detail-profile">
        ${portrait(student)}
        <p class="detail-name">${escape(fullName(student))}</p>
        <p class="detail-code">${escape(student.code)}</p>
        ${status(student)}
      </div>
      <dl class="detail-fields">
        <div><dt>Fotografía</dt><dd>${student.photo ? 'Agregada en esta vista' : 'Sin foto'}</dd></div>
        <div><dt>Documento</dt><dd>${escape(documentText)}</dd></div>
      </dl>
      <div class="detail-actions">
        <button class="button button-secondary" type="button" data-action="edit">${icon('edit')}Editar datos</button>
        <button class="button button-secondary" type="button" data-action="photo">${icon('camera')}${student.photo ? 'Cambiar fotografía' : 'Agregar fotografía'}</button>
      </div>
      ${student.active ? '<button class="detail-link" type="button" data-action="deactivate">Desactivar estudiante</button>' : ''}`;
  }

  const stateMessages = {
    loading: ['Cargando estudiantes', 'Espera un momento mientras se obtiene la información.'],
    empty: ['Aún no hay estudiantes', 'Cuando agregues un estudiante, aparecerá en este listado.'],
    offline: ['No hay conexión', 'Revisa tu conexión y vuelve a intentarlo.'],
    error: ['No se pudo cargar el listado', 'Ocurrió un problema al consultar los estudiantes. Inténtalo nuevamente.'],
    session: ['Tu sesión ha vencido', 'Vuelve a iniciar sesión para continuar.'],
    permission: ['No tienes acceso a esta información', 'Solicita acceso a la administración del colegio.'],
  };

  function render() {
    const mode = previewState.value;
    const message = stateMessages[mode];
    const query = normalize(search.value.trim());
    const dni = dniSearch.value.trim();
    const shift = shiftFilter.value;
    const filter = statusFilter.value;
    const visible = students.filter(student => {
      const matchesText = normalize(`${fullName(student)} ${student.code}`).includes(query);
      const matchesDni = !dni || (normalize(student.documentType || '') === 'dni' && (student.documentNumber || '').includes(dni));
      const matchesShift = shift === 'all' || student.shift === shift;
      const matchesStatus = filter === 'all' || student.active === (filter === 'active');
      return matchesText && matchesDni && matchesShift && matchesStatus;
    });
    const showRows = !message;
    byId('addStudent').disabled = ['loading', 'offline', 'error', 'session', 'permission'].includes(mode);
    search.disabled = Boolean(message);
    dniSearch.disabled = Boolean(message);
    shiftFilter.disabled = Boolean(message);
    statusFilter.disabled = Boolean(message);
    document.querySelector('.student-list-head').hidden = !showRows || visible.length === 0;
    byId('studentCount').textContent = showRows ? `${visible.length} ${visible.length === 1 ? 'estudiante' : 'estudiantes'}` : '';
    list.hidden = !showRows || visible.length === 0;
    const listMessage = byId('listMessage');

    if (message) {
      listMessage.hidden = false;
      listMessage.innerHTML = `<span class="message-icon">${icon(mode === 'permission' ? 'lock' : 'alert')}</span><h3>${message[0]}</h3><p>${message[1]}</p>${['offline', 'error'].includes(mode) ? '<button class="button button-secondary" type="button" data-action="retry">Volver a intentar</button>' : ''}`;
      renderDetail(null);
      return;
    }

    if (!visible.length) {
      listMessage.hidden = false;
      listMessage.innerHTML = students.length === 0
        ? `<span class="message-icon">${icon('users')}</span><h3>Aún no hay estudiantes</h3><p>Cuando agregues un estudiante, aparecerá en este listado.</p>`
        : `<span class="message-icon">${icon('search')}</span><h3>No encontramos estudiantes</h3><p>Prueba con otro nombre, DNI, código o filtro.</p><button class="button button-secondary" type="button" data-action="clear-search">Limpiar búsqueda</button>`;
      renderDetail(null);
      return;
    }

    listMessage.hidden = true;
    if (!visible.some(student => student.id === selectedId)) selectedId = visible[0].id;
    list.innerHTML = visible.map(student => `
      <li><button type="button" class="student-row${student.id === selectedId ? ' is-selected' : ''}" data-student="${escape(student.id)}" aria-pressed="${student.id === selectedId}">
        <span class="row-person"><span class="student-avatar" aria-hidden="true">${icon('person')}</span><span class="row-copy"><span class="row-name">${escape(fullName(student))}</span><span class="row-subline">${student.photo ? 'Con fotografía' : 'Sin fotografía'}</span></span></span>
        <span class="student-code">${escape(student.code)}</span>${status(student)}<svg class="icon row-arrow" aria-hidden="true"><use href="#icon-chevron"></use></svg>
      </button></li>`).join('');
    renderDetail(currentStudent());
  }

  function releaseTemporaryPhoto() {
    if (temporaryPhoto) URL.revokeObjectURL(temporaryPhoto);
    temporaryPhoto = '';
  }

  function closeDialog() {
    releaseTemporaryPhoto();
    if (dialog.open) dialog.close();
    if (opener && opener.isConnected) opener.focus();
  }

  function showDialog(title, description, content, footer) {
    if (!dialog.open) opener = document.activeElement;
    dialog.innerHTML = `
      <header class="dialog-header"><div><h2 id="dialogTitle" tabindex="-1">${escape(title)}</h2><p>${escape(description)}</p></div><button class="icon-button" type="button" data-dialog-action="close" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="dialog-content">${content}</div>
      <footer class="dialog-footer">${footer}</footer>`;
    if (!dialog.open) dialog.showModal();
    byId('dialogTitle').focus();
  }

  function field(id, label, value, options = {}) {
    const { required = false, readonly = false, max = 150, hint = '', full = false } = options;
    return `<label class="form-field${full ? ' full' : ''}" for="field-${id}"><span>${label}${required ? ' <span aria-hidden="true">*</span>' : ''}</span><input id="field-${id}" name="${id}" value="${escape(value)}" maxlength="${max}" ${required ? 'required' : ''} ${readonly ? 'readonly' : ''} aria-describedby="error-${id}${hint ? ` hint-${id}` : ''}">${hint ? `<span class="field-hint" id="hint-${id}">${hint}</span>` : ''}<span class="field-error" id="error-${id}" role="alert"></span></label>`;
  }

  function openEditor(mode, preserved) {
    const student = mode === 'edit' ? currentStudent() : null;
    if (mode === 'edit' && !student) return;
    draft = preserved || (student ? { ...student, reason: '' } : { code: '', givenNames: '', familyNames: '', documentType: '', documentNumber: '', reason: '' });
    draft.mode = mode;
    const conflict = previewState.value === 'conflict' && mode === 'edit';
    const content = `
      ${conflict ? `<div class="form-alert">${icon('alert')}<span>Este registro cambió desde que lo abriste. Actualiza la información antes de continuar.</span></div>` : ''}
      <form id="studentForm" novalidate>
        <div class="form-grid">
          ${field('code', 'Código institucional', draft.code, { required: true, readonly: mode === 'edit', max: 50, full: true, hint: mode === 'edit' ? 'El código se conserva para proteger el historial.' : 'Identificador único dentro del colegio.' })}
          ${field('givenNames', 'Nombres', draft.givenNames, { required: true })}
          ${field('familyNames', 'Apellidos', draft.familyNames, { required: true })}
        </div>
        <p class="form-section-label">Documento de identidad <span class="field-hint">· Opcional</span></p>
        <div class="form-grid">
          ${field('documentType', 'Tipo de documento', draft.documentType, { readonly: mode === 'edit', max: 30 })}
          ${field('documentNumber', 'Número de documento', draft.documentNumber, { readonly: mode === 'edit', max: 30 })}
          ${mode === 'edit' ? `<label class="form-field full" for="field-reason"><span>Motivo de la modificación <span aria-hidden="true">*</span></span><textarea id="field-reason" name="reason" maxlength="1000" required aria-describedby="hint-reason error-reason">${escape(draft.reason)}</textarea><span class="field-hint" id="hint-reason">Describe el cambio en al menos 10 caracteres.</span><span class="field-error" id="error-reason" role="alert"></span></label>` : ''}
        </div>
      </form>`;
    const footer = `<button class="button button-quiet" type="button" data-dialog-action="close">Cancelar</button>${conflict ? '<button class="button button-secondary" type="button" data-dialog-action="refresh">Actualizar datos</button>' : '<button class="button button-primary" type="submit" form="studentForm">Revisar datos</button>'}`;
    showDialog(mode === 'edit' ? 'Editar estudiante' : 'Agregar estudiante', 'Completa los datos de identificación del estudiante.', content, footer);
  }

  function invalid(id, message) {
    const input = byId(`field-${id}`);
    input.setAttribute('aria-invalid', 'true');
    byId(`error-${id}`).textContent = message;
    return input;
  }

  function readStudentForm() {
    const read = id => byId(`field-${id}`).value.trim();
    const proposed = {
      ...draft,
      code: read('code'),
      givenNames: read('givenNames'),
      familyNames: read('familyNames'),
      documentType: read('documentType'),
      documentNumber: read('documentNumber'),
      reason: draft.mode === 'edit' ? read('reason') : '',
    };
    let firstError;
    for (const [id, label] of [['code', 'el código'], ['givenNames', 'los nombres'], ['familyNames', 'los apellidos']]) {
      if (!proposed[id]) firstError ||= invalid(id, `Ingresa ${label}.`);
    }
    if (draft.mode === 'create' && proposed.code && students.some(student => normalize(student.code) === normalize(proposed.code))) {
      firstError ||= invalid('code', 'Este código ya está registrado.');
    }
    if (draft.mode === 'edit' && proposed.reason.length < 10) firstError ||= invalid('reason', 'Escribe un motivo de al menos 10 caracteres.');
    if (firstError) { firstError.focus(); return; }
    draft = proposed;
    reviewStudent();
  }

  function reviewStudent() {
    const documentText = draft.documentNumber ? `${draft.documentType || 'Documento'} · ${draft.documentNumber}` : 'No registrado';
    const content = `<h3>Revisa los datos</h3><p>Confirma que la información sea correcta antes de continuar.</p>
      <dl class="review-list">
        <div><dt>Código</dt><dd>${escape(draft.code)}</dd></div>
        <div><dt>Estudiante</dt><dd>${escape(`${draft.givenNames} ${draft.familyNames}`)}</dd></div>
        <div><dt>Documento</dt><dd>${escape(documentText)}</dd></div>
        ${draft.mode === 'edit' ? `<div><dt>Motivo</dt><dd>${escape(draft.reason)}</dd></div>` : ''}
      </dl>
      <p>Esta pantalla todavía no está conectada y no guarda cambios.</p>`;
    showDialog('Revisar información', 'Verifica los datos del estudiante.', content,
      '<button class="button button-quiet" type="button" data-dialog-action="close">Cancelar</button><button class="button button-secondary" type="button" data-dialog-action="back">Atrás</button><button class="button button-primary" type="button" data-dialog-action="apply-student">Continuar</button>');
  }

  function applyStudent() {
    if (!draft) return;
    if (draft.mode === 'create') {
      const created = { id: `example-${nextId++}`, code: draft.code, givenNames: draft.givenNames, familyNames: draft.familyNames, documentType: draft.documentType, documentNumber: draft.documentNumber, active: true, photo: '' };
      students.unshift(created);
      selectedId = created.id;
    } else {
      const student = currentStudent();
      if (!student) return;
      student.givenNames = draft.givenNames;
      student.familyNames = draft.familyNames;
    }
    search.value = '';
    dniSearch.value = '';
    shiftFilter.value = 'all';
    statusFilter.value = 'all';
    closeDialog();
    render();
    focusSelected();
    showNotice('Los cambios no se guardaron. La pantalla aún no está conectada.');
  }

  function openPhoto() {
    const student = currentStudent();
    if (!student) return;
    releaseTemporaryPhoto();
    const content = `<h3>${escape(fullName(student))}</h3><div class="photo-picker"><div id="photoPreview">${portrait(student)}</div><p>La fotografía no se enviará al servidor. No uses fotografías reales en esta pantalla.</p></div>
      <form id="photoForm" novalidate><label class="form-field" for="photoFile"><span>Seleccionar fotografía</span><input class="file-input" id="photoFile" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photoHint photoError"><span class="field-hint" id="photoHint">JPG, PNG o WebP · hasta 2 MB.</span><span class="field-error" id="photoError" role="alert"></span></label></form>`;
    showDialog('Fotografía del estudiante', 'Una fotografía facilita la identificación de la persona.', content,
      '<button class="button button-quiet" type="button" data-dialog-action="close">Cancelar</button><button class="button button-primary" type="submit" form="photoForm">Continuar</button>');
  }

  function validatePhoto() {
    const input = byId('photoFile');
    const file = input.files && input.files[0];
    const error = byId('photoError');
    releaseTemporaryPhoto();
    if (!file) { error.textContent = 'Selecciona una fotografía.'; input.setAttribute('aria-invalid', 'true'); return false; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      error.textContent = 'Elige una imagen JPG, PNG o WebP de hasta 2 MB.';
      input.setAttribute('aria-invalid', 'true');
      return false;
    }
    error.textContent = '';
    input.removeAttribute('aria-invalid');
    temporaryPhoto = URL.createObjectURL(file);
    byId('photoPreview').innerHTML = `<span class="portrait"><img src="${escape(temporaryPhoto)}" alt="Imagen seleccionada"></span>`;
    return true;
  }

  function applyPhoto() {
    if (!temporaryPhoto && !validatePhoto()) { byId('photoFile').focus(); return; }
    const student = currentStudent();
    if (!student) return;
    if (student.photo) URL.revokeObjectURL(student.photo);
    student.photo = temporaryPhoto;
    temporaryPhoto = '';
    closeDialog();
    render();
    focusSelected();
    showNotice('La fotografía no se subió. La pantalla aún no está conectada.');
  }

  function openDeactivate() {
    const student = currentStudent();
    if (!student || !student.active) return;
    const content = `<h3>${escape(fullName(student))}</h3><p>Al desactivar, no podrá registrar nuevas asistencias. Se conservará su historial y se revocará su credencial.</p>
      <form id="deactivateForm" novalidate><label class="form-field" for="field-deactivateReason" style="margin-top:20px"><span>Motivo de la desactivación <span aria-hidden="true">*</span></span><textarea id="field-deactivateReason" maxlength="1000" required aria-describedby="hint-deactivateReason error-deactivateReason"></textarea><span class="field-hint" id="hint-deactivateReason">Describe el motivo en al menos 10 caracteres.</span><span class="field-error" id="error-deactivateReason" role="alert"></span></label></form>
      <p>Esta vista no modifica registros reales.</p>`;
    showDialog('Desactivar estudiante', 'Revisa el efecto antes de continuar.', content,
      '<button class="button button-quiet" type="button" data-dialog-action="close">Cancelar</button><button class="button button-danger" type="submit" form="deactivateForm">Continuar</button>');
  }

  function applyDeactivate() {
    const input = byId('field-deactivateReason');
    if (input.value.trim().length < 10) { invalid('deactivateReason', 'Escribe un motivo de al menos 10 caracteres.').focus(); return; }
    const student = currentStudent();
    if (!student) return;
    student.active = false;
    closeDialog();
    render();
    focusSelected();
    showNotice('No se modificó ningún registro. La pantalla aún no está conectada.');
  }

  byId('addStudent').addEventListener('click', () => openEditor('create'));
  search.addEventListener('input', render);
  dniSearch.addEventListener('input', render);
  shiftFilter.addEventListener('change', render);
  statusFilter.addEventListener('change', render);
  list.addEventListener('click', event => {
    const row = event.target.closest('[data-student]');
    if (!row) return;
    selectedId = row.dataset.student;
    render();
    const selected = list.querySelector(`[data-student="${selectedId}"]`);
    if (selected) selected.focus();
  });
  detail.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'edit') openEditor('edit');
    if (action === 'photo') openPhoto();
    if (action === 'deactivate') openDeactivate();
  });
  byId('listMessage').addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'retry') { previewState.value = 'normal'; render(); }
    if (action === 'clear-search') { search.value = ''; dniSearch.value = ''; shiftFilter.value = 'all'; statusFilter.value = 'all'; render(); search.focus(); }
  });
  dialog.addEventListener('click', event => {
    const action = event.target.closest('[data-dialog-action]')?.dataset.dialogAction;
    if (action === 'close') closeDialog();
    if (action === 'back' && draft) openEditor(draft.mode, draft);
    if (action === 'apply-student') applyStudent();
    if (action === 'refresh') { previewState.value = 'normal'; openEditor('edit'); }
  });
  dialog.addEventListener('submit', event => {
    event.preventDefault();
    if (event.target.id === 'studentForm') readStudentForm();
    if (event.target.id === 'photoForm') applyPhoto();
    if (event.target.id === 'deactivateForm') applyDeactivate();
  });
  dialog.addEventListener('change', event => { if (event.target.id === 'photoFile') validatePhoto(); });
  dialog.addEventListener('input', event => {
    const input = event.target;
    if (!input.id.startsWith('field-')) return;
    input.removeAttribute('aria-invalid');
    const error = byId(`error-${input.id.slice(6)}`);
    if (error) error.textContent = '';
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });

  const menuButton = byId('menuButton');
  const backdrop = byId('sidebarBackdrop');
  function setMenu(open) {
    document.body.classList.toggle('nav-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
    backdrop.hidden = !open;
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  backdrop.addEventListener('click', () => { setMenu(false); menuButton.focus(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !dialog.open && document.body.classList.contains('nav-open')) { setMenu(false); menuButton.focus(); }
  });
  byId('settingsToggle').addEventListener('click', event => {
    const expanded = event.currentTarget.getAttribute('aria-expanded') === 'true';
    event.currentTarget.setAttribute('aria-expanded', String(!expanded));
    byId('settingsChildren').hidden = expanded;
  });
  window.addEventListener('pagehide', () => {
    releaseTemporaryPhoto();
    students.forEach(student => { if (student.photo) URL.revokeObjectURL(student.photo); });
  });

  render();
})();
