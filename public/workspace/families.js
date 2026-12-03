/* ST-10 · Apoderados y vínculos híbrido integrado en /workspace (DEC-20 + DEC-23) */
var SchoolFamilies = (function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function newUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'AP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function buildQrPreviewSvg(seedText) {
    let hash = 2166136261;
    const text = String(seedText || 'MPB');
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const size = 15;
    const cells = [];
    const isFinder = (r, c) =>
      (r < 5 && c < 5) || (r < 5 && c >= size - 5) || (r >= size - 5 && c < 5);

    const drawFinder = (ox, oy) => {
      cells.push(`<rect x="${ox}" y="${oy}" width="5" height="5" rx="0.6" fill="#2c2320"/>`);
      cells.push(`<rect x="${ox + 0.8}" y="${oy + 0.8}" width="3.4" height="3.4" fill="#fff"/>`);
      cells.push(`<rect x="${ox + 1.5}" y="${oy + 1.5}" width="2" height="2" fill="#7a243a"/>`);
    };
    drawFinder(0, 0);
    drawFinder(size - 5, 0);
    drawFinder(0, size - 5);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFinder(r, c)) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 3) % 2 === 0) {
          cells.push(`<rect x="${c}" y="${r}" width="0.88" height="0.88" rx="0.15" fill="#2c2320"/>`);
        }
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${cells.join('')}</svg>`;
  }

  function downloadBase64Pdf(doc, base64, fileName) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    downloadPdf(doc, new Blob([bytes], { type: 'application/pdf' }), fileName);
  }

  function downloadPdf(doc, blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = fileName;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function flyerPageCount(count) {
    return count + (count === 1 ? ' página A4' : ' páginas A4');
  }

  function flyerDate(timestamp) {
    return new Date(timestamp).toLocaleDateString('es-PE', {
      dateStyle: 'medium', timeZone: 'America/Lima',
    });
  }

  function downloadSampleCsv(doc) {
    const csv = [
      'codigo_estudiante,nombres_apoderado,apellidos_apoderado,parentesco,celular,correo,dni_apoderado',
      'EST-2026-0101,Carmen,Rojas Quispe,Madre,+51 987 412 309,carmen.rojas@ejemplo.pe,42819304',
      'EST-2026-0301,Carmen,Rojas Quispe,Madre,+51 987 412 309,carmen.rojas@ejemplo.pe,42819304',
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = 'plantilla-apoderados-hermanos.csv';
    doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const str = String(reader.result || '');
        const comma = str.indexOf(',');
        resolve(comma >= 0 ? str.slice(comma + 1) : str);
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
      reader.readAsDataURL(file);
    });
  }

  const importMappingFields = [
    ['studentCode', 'Código del estudiante'],
    ['studentDocument', 'Documento del estudiante'],
    ['guardianGivenNames', 'Nombres del apoderado'],
    ['guardianFamilyNames', 'Apellidos del apoderado'],
    ['guardianPhone', 'Celular del apoderado'],
    ['guardianEmail', 'Correo del apoderado'],
    ['guardianDocument', 'DNI del apoderado'],
    ['relationship', 'Parentesco'],
    ['isPrimaryContact', 'Contacto principal'],
  ];

  function mount(options) {
    const { root, doc, schoolId, fetcher, onAccessFailure } = options;
    let disposed = false;
    let busy = false;
    let loadSeq = 0;
    let importPreviewSeq = 0;
    const abortCtrl = new AbortController();

    const state = {
      loading: true,
      error: '',
      banner: null,
      mfaVerified: false,
      schoolName: '',
      academicYearId: null,
      academicYearName: '',
      sections: [],
      students: [],
      guardians: [],
      links: [],
      flyerBatches: [],
      viewMode: 'students', // 'students' | 'guardians'
      selectedId: '',
      search: '',
      sectionFilter: 'ALL',
      coverageFilter: 'ALL',
      deferredRender: false,
      pendingManualKey: null,
      pendingFlyerKey: null,
      flyerReview: null,
      pendingRevokeKey: null,
      pendingCommitKey: null,
      revokeTargetLinkId: null,
      contactTarget: null,
      codeTarget: null,
      pendingSingleFlyerKeys: new Map(),
      importFile: null, // { fileName, fileBase64 }
      importCommit: null,
    };

    async function api(path, opts) {
      const init = {
        method: opts && opts.method ? opts.method : 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: abortCtrl.signal,
        headers: {
          Accept: opts?.pdf ? 'application/pdf, application/json' : 'application/json',
          ...(opts && opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(opts && opts.idempotencyKey ? { 'Idempotency-Key': opts.idempotencyKey } : {}),
        },
        ...(opts && opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
      };
      let response;
      try {
        response = await fetcher(path, init);
      } catch (err) {
        if (err && err.name === 'AbortError') return { aborted: true };
        return { ok: false, status: 0, message: 'No pudimos conectar con el servidor. Verifica tu conexión.' };
      }
      let payload = null;
      if (opts?.pdf && response.ok) {
        try {
          if (!response.headers.get('Content-Type')?.startsWith('application/pdf')) throw new Error();
          return { ok: true, data: await response.blob() };
        } catch {
          return { ok: false, status: response.status, message: 'No pudimos leer el PDF. Intenta descargar el mismo lote otra vez.' };
        }
      }
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (response.status === 401) {
        if (!disposed && onAccessFailure) onAccessFailure('expired');
        return { ok: false, status: 401, message: 'Tu sesión expiró.' };
      }
      if (!response.ok) {
        const msg =
          (payload && payload.error && payload.error.message) ||
          (response.status === 403
            ? 'Esta acción requiere sesión de Administrador con segundo factor (MFA) verificado.'
            : 'No pudimos completar la solicitud.');
        return { ok: false, status: response.status, code: payload?.error?.code || '', message: msg };
      }
      return { ok: true, status: response.status, data: payload };
    }

    function activeLinksForStudent(studentId) {
      return state.links.filter((l) => l.studentId === studentId);
    }

    function activeLinksForGuardian(guardianId) {
      return state.links.filter((l) => l.guardianId === guardianId);
    }

    function getStudent(id) {
      return state.students.find((s) => s.id === id) || null;
    }

    function getGuardian(id) {
      return state.guardians.find((g) => g.id === id) || null;
    }

    function safeRender() {
      if (disposed) return;
      if (root.querySelector('dialog[open]')) {
        state.deferredRender = true;
        return;
      }
      state.deferredRender = false;
      renderShell();
    }

    function flushDeferredRender() {
      if (!disposed && state.deferredRender && !root.querySelector('dialog[open]')) {
        state.deferredRender = false;
        renderShell();
      }
    }

    async function loadDirectory() {
      const seq = ++loadSeq;
      state.loading = true;
      state.error = '';
      if (!state.students.length && !state.guardians.length) safeRender();

      const res = await api(`/api/v1/families?schoolId=${encodeURIComponent(schoolId)}`);
      if (disposed || seq !== loadSeq || res.aborted) return;

      state.loading = false;
      if (!res.ok) {
        state.error = res.message;
        safeRender();
        return;
      }

      const d = res.data || {};
      state.mfaVerified = Boolean(d.mfaVerified);
      state.schoolName = String(d.schoolName || '');
      state.academicYearId = d.academicYearId || null;
      state.academicYearName = String(d.academicYearName || '');
      state.sections = Array.isArray(d.sections) ? d.sections : [];
      state.students = Array.isArray(d.students) ? d.students : [];
      state.guardians = Array.isArray(d.guardians) ? d.guardians : [];
      state.links = Array.isArray(d.links) ? d.links : [];
      state.flyerBatches = Array.isArray(d.flyerBatches) ? d.flyerBatches : [];
      safeRender();
    }

    function studentMatches(stu) {
      if (state.sectionFilter !== 'ALL' && stu.sectionId !== state.sectionFilter) return false;
      const links = activeLinksForStudent(stu.id);
      const guardians = links.map((l) => getGuardian(l.guardianId)).filter(Boolean);
      const hasActivePortal = guardians.some((g) => g.portalActive);

      if (state.coverageFilter === 'UNCOVERED' && links.length > 0) return false;
      if (state.coverageFilter === 'QR_PENDING' && hasActivePortal) return false;
      if (state.coverageFilter === 'ACTIVE_PORTAL' && !hasActivePortal) return false;

      const q = state.search.trim().toLowerCase();
      if (q) {
        const gText = guardians.map((g) => `${g.displayName} ${g.phone || ''} ${g.email || ''}`).join(' ');
        const hay = `${stu.label} ${stu.code} ${stu.sectionLabel} ${stu.codeHint || ''} ${gText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }

    function guardianMatches(gua) {
      const links = activeLinksForGuardian(gua.id);
      if (!links.length) return false;
      const students = links.map((l) => getStudent(l.studentId)).filter(Boolean);

      if (state.sectionFilter !== 'ALL' && !students.some((s) => s.sectionId === state.sectionFilter)) {
        return false;
      }
      if (state.coverageFilter === 'UNCOVERED') return false;
      if (state.coverageFilter === 'QR_PENDING' && gua.portalActive) return false;
      if (state.coverageFilter === 'ACTIVE_PORTAL' && !gua.portalActive) return false;

      const q = state.search.trim().toLowerCase();
      if (q) {
        const sText = students.map((s) => `${s.label} ${s.code} ${s.sectionLabel}`).join(' ');
        const hay = `${gua.displayName} ${gua.phone || ''} ${gua.email || ''} ${sText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }

    function buildStudentInspectorHtml(stu) {
      if (!stu) {
        return `<div class="st-fam-empty">Selecciona un estudiante del listado para revisar sus vínculos y su volante QR familiar.</div>`;
      }
      const links = activeLinksForStudent(stu.id);
      const guardians = links
        .map((l) => ({ link: l, guardian: getGuardian(l.guardianId) }))
        .filter((x) => x.guardian);

      const qrBadge = stu.codeHint
        ? 'Disponible'
        : stu.hasConsumedQr
          ? 'Usado'
          : 'Por emitir';
      const qrSeed = stu.codeHint || stu.code;
      const qrCaption = stu.codeHint
        ? 'Código vigente listo para entregar. Al escanearlo el padre activa su acceso en 1 minuto.'
        : stu.hasConsumedQr
          ? 'El volante anterior ya fue activado. Puedes generar uno nuevo si otro apoderado necesita vincularse.'
          : 'Aún no se ha impreso volante para este estudiante. Descárgalo aquí o en lote por sección.';

      const guardiansHtml = guardians.length
        ? `<ul class="st-fam-cards">${guardians
            .map(
              ({ link, guardian }) => `
              <li class="st-fam-card">
                <div class="st-fam-card-top">
                  <div>
                    <strong>${escapeHtml(guardian.displayName)}</strong>
                    <span class="st-fam-chip">${escapeHtml(link.relationship)}</span>
                  </div>
                  ${link.isPrimaryContact ? '<span class="st-fam-primary-badge">Contacto principal</span>' : ''}
                </div>
                <div class="st-fam-card-lines">
                  <span>Celular: ${escapeHtml(guardian.phone || 'No registrado')}</span>
                  <span>Correo: ${escapeHtml(guardian.email || 'Se completará al escanear QR')}</span>
                </div>
                <div class="st-fam-card-foot">
                  <span>${guardian.portalActive ? 'Portal activo (solo lectura)' : 'Pendiente activar contraseña'}</span>
                  <div class="st-fam-card-actions">
                    <button class="st-fam-link-btn" type="button" data-fam-edit-contact="${escapeHtml(guardian.id)}" data-fam-contact-link="${escapeHtml(link.id)}" ${state.mfaVerified ? '' : 'disabled'}>Editar contacto</button>
                    <button class="st-fam-link-btn is-danger" type="button" data-fam-revoke="${escapeHtml(link.id)}">Revocar vínculo</button>
                  </div>
                </div>
              </li>`
            )
            .join('')}</ul>`
        : `<p class="st-fam-note">Este estudiante aún no tiene apoderado vinculado. Descarga su volante QR o regístralo manualmente.</p>`;

      return `
        <div class="st-fam-insp-head">
          <h3>${escapeHtml(stu.label)}</h3>
          <p>${escapeHtml(stu.code)} · ${escapeHtml(stu.sectionLabel)}</p>
        </div>

        <section class="st-fam-qr-card" aria-label="Volante QR familiar del estudiante">
          <div class="st-fam-qr-top">
            <h4>Volante QR de activación familiar</h4>
            <span class="st-fam-chip">${escapeHtml(qrBadge)}</span>
          </div>
          <div class="st-fam-qr-body">
            <div class="st-fam-qr-mini">${buildQrPreviewSvg(qrSeed)}</div>
            <div class="st-fam-qr-info">
              <span class="st-fam-qr-code">${escapeHtml(stu.codeHint || 'Generación en 1 clic')}</span>
              <p>${escapeHtml(qrCaption)}</p>
            </div>
          </div>
          <div class="st-fam-qr-actions">
            <button class="st-fam-btn is-sm" type="button" data-fam-single-flyer="${escapeHtml(stu.id)}" ${!state.mfaVerified ? 'disabled title="Verifica MFA primero"' : ''}>
              ${stu.codeHint ? 'Reemitir volante PDF' : 'Descargar volante PDF'}
            </button>
            <button class="st-fam-btn is-sm" type="button" data-fam-manual-stu="${escapeHtml(stu.id)}" ${!state.mfaVerified ? 'disabled title="Verifica MFA primero"' : ''}>
              + Vincular manual
            </button>
            ${stu.pendingCodeId && stu.codeHint ? `
              <button class="st-fam-link-btn is-danger" type="button" data-fam-revoke-code="${escapeHtml(stu.id)}" ${state.mfaVerified ? '' : 'disabled'}>Revocar código</button>
            ` : ''}
          </div>
        </section>

        <section class="st-fam-insp-sec">
          <div class="st-fam-insp-sec-head">
            <h4>Apoderados autorizados (${guardians.length})</h4>
          </div>
          ${guardiansHtml}
        </section>
      `;
    }

    function buildGuardianInspectorHtml(gua) {
      if (!gua) {
        return `<div class="st-fam-empty">Selecciona un apoderado para revisar los hijos vinculados bajo su cuenta familiar.</div>`;
      }
      const links = activeLinksForGuardian(gua.id);
      const cardsHtml = links
        .map((link) => {
          const stu = getStudent(link.studentId);
          if (!stu) return '';
          return `
            <li class="st-fam-card">
              <div class="st-fam-card-top">
                <div>
                  <strong>${escapeHtml(stu.label)} · ${escapeHtml(stu.code)}</strong>
                  <span class="st-fam-chip">${escapeHtml(link.relationship)}</span>
                </div>
                ${link.isPrimaryContact ? '<span class="st-fam-primary-badge">Contacto principal</span>' : ''}
              </div>
              <div class="st-fam-card-lines">
                <span>${escapeHtml(stu.sectionLabel)}</span>
              </div>
              <div class="st-fam-card-foot">
                <span>Consulta autorizada de Puerta y Aula</span>
                <button class="st-fam-link-btn is-danger" type="button" data-fam-revoke="${escapeHtml(link.id)}">Revocar vínculo</button>
              </div>
            </li>
          `;
        })
        .join('');

      return `
        <div class="st-fam-insp-head st-fam-guardian-head">
          <div>
            <h3>${escapeHtml(gua.displayName)}</h3>
            <p>${escapeHtml(gua.phone || 'Sin celular')}${gua.email ? ` · ${escapeHtml(gua.email)}` : ''}</p>
          </div>
          <button class="st-fam-btn is-sm" type="button" data-fam-edit-contact="${escapeHtml(gua.id)}" ${state.mfaVerified ? '' : 'disabled'}>Editar contacto</button>
        </div>

        <section class="st-fam-insp-sec" style="border-top:0; margin-top:12px; padding-top:0;">
          <div class="st-fam-insp-sec-head">
            <h4>Hijos vinculados (${links.length})</h4>
            <button class="st-fam-link-btn" type="button" data-fam-add-sibling="${escapeHtml(gua.id)}">+ Sumar hermano</button>
          </div>
          <ul class="st-fam-cards">${cardsHtml}</ul>
        </section>

        <section class="st-fam-insp-sec">
          <div class="st-fam-insp-sec-head"><h4>Portal familiar</h4></div>
          <div class="st-fam-note">
            ${gua.portalActive ? 'Cuenta activa en el Portal Familiar (100 % solo lectura sobre la asistencia detallada de sus hijos).' : 'Datos precargados; activará su contraseña personal al escanear el volante QR.'}
          </div>
        </section>
      `;
    }

    function updateListAndInspector() {
      const listEl = root.querySelector('#stFamList');
      const headEl = root.querySelector('#stFamListHead');
      const titleEl = root.querySelector('#stFamMainTitle');
      const descEl = root.querySelector('#stFamMainDesc');
      const countEl = root.querySelector('#stFamCount');
      const emptyEl = root.querySelector('#stFamEmpty');
      const inspEl = root.querySelector('#stFamInspector');
      if (!listEl || !headEl || !inspEl) return;

      const coveredCount = state.students.filter((s) => activeLinksForStudent(s.id).length > 0).length;
      const uncoveredCount = state.students.length - coveredCount;
      const activeGuardians = state.guardians.filter((g) => activeLinksForGuardian(g.id).length > 0);
      const portalActiveCount = activeGuardians.filter((g) => g.portalActive).length;

      const setTxt = (sel, txt) => {
        const node = root.querySelector(sel);
        if (node) node.textContent = txt;
      };
      setTxt('#stFamMetricCovered', `${coveredCount}/${state.students.length}`);
      setTxt('#stFamMetricUncovered', String(uncoveredCount));
      setTxt('#stFamMetricPortal', String(portalActiveCount));
      setTxt('#stFamBadgeStu', String(state.students.length));
      setTxt('#stFamBadgeGua', String(activeGuardians.length));

      root.querySelectorAll('[data-fam-view]').forEach((btn) => {
        const active = btn.dataset.famView === state.viewMode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      if (state.viewMode === 'students') {
        titleEl.textContent = 'Cobertura familiar del padrón' + (state.academicYearName ? ' · ' + state.academicYearName : '');
        descEl.textContent =
          'Verifica qué estudiantes tienen apoderado vinculado y quiénes requieren volante QR de activación.';
        headEl.innerHTML =
          '<span>Estudiante y sección</span><span>Apoderados vinculados</span><span>Acceso familiar</span>';

        const items = state.students.filter(studentMatches);
        countEl.textContent = items.length === 1 ? '1 estudiante' : `${items.length} estudiantes`;

        if (!items.length) {
          listEl.innerHTML = '';
          emptyEl.hidden = false;
          inspEl.innerHTML = buildStudentInspectorHtml(null);
          return;
        }

        emptyEl.hidden = true;
        if (!items.some((s) => s.id === state.selectedId)) {
          state.selectedId = items[0].id;
        }

        listEl.innerHTML = items
          .map((stu) => {
            const selected = stu.id === state.selectedId;
            const links = activeLinksForStudent(stu.id);
            const guardians = links
              .map((l) => ({ link: l, guardian: getGuardian(l.guardianId) }))
              .filter((x) => x.guardian);
            const hasPortal = guardians.some((x) => x.guardian.portalActive);

            const linkedHtml = guardians.length
              ? guardians
                  .map(
                    ({ link, guardian }) =>
                      `<span class="st-fam-line"><strong>${escapeHtml(guardian.displayName)}</strong><span class="st-fam-chip">${escapeHtml(link.relationship)}</span></span>`
                  )
                  .join('')
              : '<span class="st-fam-uncovered">Sin apoderado vinculado</span>';

            const accessHtml = hasPortal
              ? '<span class="st-fam-pill-active">Portal activo</span>'
              : stu.codeHint
                ? `<span class="st-fam-pill-qr">QR: ${escapeHtml(stu.codeHint)}</span>`
                : '<span class="st-fam-pill-qr">Volante pendiente</span>';

            const primaryGuardian =
              guardians.find((x) => x.link.isPrimaryContact)?.guardian || guardians[0]?.guardian;

            return `
              <li>
                <button class="st-fam-row${selected ? ' is-selected' : ''}" type="button" data-fam-row="${escapeHtml(stu.id)}" aria-pressed="${selected ? 'true' : 'false'}">
                  <span class="st-fam-person">
                    <span class="st-fam-avatar${guardians.length ? '' : ' is-uncovered'}" aria-hidden="true">${escapeHtml(stu.code.slice(-2))}</span>
                    <span class="st-fam-person-copy">
                      <span class="st-fam-person-name">${escapeHtml(stu.label)} · ${escapeHtml(stu.code)}</span>
                      <span class="st-fam-person-sub">${escapeHtml(stu.sectionLabel)}</span>
                    </span>
                  </span>
                  <span class="st-fam-stack">${linkedHtml}</span>
                  <span class="st-fam-access-col">
                    ${accessHtml}
                    ${primaryGuardian && primaryGuardian.phone ? `<span class="st-fam-phone-micro">${escapeHtml(primaryGuardian.phone)}</span>` : ''}
                  </span>
                </button>
              </li>
            `;
          })
          .join('');

        inspEl.innerHTML = buildStudentInspectorHtml(getStudent(state.selectedId));
      } else {
        titleEl.textContent = 'Familias y hermanos vinculados';
        descEl.textContent =
          'Un mismo apoderado agrupa automáticamente a varios hermanos bajo una sola cuenta de consulta.';
        headEl.innerHTML =
          '<span>Apoderado y contacto</span><span>Hijos vinculados</span><span>Cuenta familiar</span>';

        const items = state.guardians.filter(guardianMatches);
        countEl.textContent = items.length === 1 ? '1 apoderado' : `${items.length} apoderados`;

        if (!items.length) {
          listEl.innerHTML = '';
          emptyEl.hidden = false;
          inspEl.innerHTML = buildGuardianInspectorHtml(null);
          return;
        }

        emptyEl.hidden = true;
        if (!items.some((g) => g.id === state.selectedId)) {
          state.selectedId = items[0].id;
        }

        listEl.innerHTML = items
          .map((gua) => {
            const selected = gua.id === state.selectedId;
            const links = activeLinksForGuardian(gua.id);
            const childrenHtml = links
              .map((l) => {
                const stu = getStudent(l.studentId);
                return stu
                  ? `<span class="st-fam-line"><strong>${escapeHtml(stu.label)}</strong><span class="st-fam-chip">${escapeHtml(stu.sectionLabel.split('·')[0].trim())}</span></span>`
                  : '';
              })
              .join('');

            return `
              <li>
                <button class="st-fam-row${selected ? ' is-selected' : ''}" type="button" data-fam-row="${escapeHtml(gua.id)}" aria-pressed="${selected ? 'true' : 'false'}">
                  <span class="st-fam-person">
                    <span class="st-fam-avatar is-guardian" aria-hidden="true">${escapeHtml(initialsOf(gua.displayName))}</span>
                    <span class="st-fam-person-copy">
                      <span class="st-fam-person-name">${escapeHtml(gua.displayName)}</span>
                      <span class="st-fam-person-sub">${escapeHtml(gua.phone || 'Sin celular')}${gua.email ? ` · ${escapeHtml(gua.email)}` : ''}</span>
                    </span>
                  </span>
                  <span class="st-fam-stack">
                    ${links.length > 1 ? `<span class="st-fam-sibling-chip">${links.length} hermanos vinculados</span>` : ''}
                    ${childrenHtml}
                  </span>
                  <span class="st-fam-access-col">
                    ${gua.portalActive ? '<span class="st-fam-pill-active">Portal activo</span>' : '<span class="st-fam-pill-qr">Pendiente activar QR</span>'}
                  </span>
                </button>
              </li>
            `;
          })
          .join('');

        inspEl.innerHTML = buildGuardianInspectorHtml(getGuardian(state.selectedId));
      }
    }

    function renderShell() {
      if (state.loading) {
        root.innerHTML = `
          <section class="state-panel" aria-busy="true">
            <h2>Cargando apoderados y vínculos</h2>
            <p>Estamos consultando la cobertura familiar del padrón escolar.</p>
          </section>`;
        return;
      }

      if (state.error) {
        root.innerHTML = `
          <section class="state-panel" role="alert">
            <h2>No pudimos cargar los vínculos familiares</h2>
            <p>${escapeHtml(state.error)}</p>
            <button class="button primary" type="button" data-fam-retry>Volver a intentar</button>
          </section>`;
        return;
      }

      const mfaBannerHtml = !state.mfaVerified
        ? `
          <div class="st-fam-banner is-warning" role="status">
            <div class="st-fam-banner-copy">
              <strong>Verificación de segundo factor (MFA) requerida para emitir volantes, importar o modificar vínculos</strong>
              <p>Puedes revisar toda la cobertura familiar en modo lectura. Para generar PDFs QR, cargar Excel o registrar cambios, confirma tu código de 6 dígitos.</p>
            </div>
            <a class="st-fam-btn is-sm is-primary" href="/access?flow=mfa">Verificar MFA</a>
          </div>`
        : '';

      const actionBannerHtml = state.banner
        ? `
          <div class="st-fam-banner ${state.banner.tone === 'success' ? 'is-success' : ''}" role="status">
            <div class="st-fam-banner-copy">
              <strong>${escapeHtml(state.banner.title)}</strong>
              ${state.banner.body ? `<p>${escapeHtml(state.banner.body)}</p>` : ''}
            </div>
            <button class="st-fam-btn is-sm" type="button" data-fam-dismiss-banner>Cerrar</button>
          </div>`
        : '';

      const sectionOptionsHtml = state.sections
        .map((sec) => `<option value="${escapeHtml(sec.id)}" ${state.sectionFilter === sec.id ? 'selected' : ''}>${escapeHtml(sec.label)}</option>`)
        .join('');

      root.innerHTML = `
        <div class="st-fam-shell">
          ${mfaBannerHtml}
          ${actionBannerHtml}

          <div class="st-fam-toolbar">
            <div class="st-fam-actions">
              <button class="st-fam-btn is-primary" type="button" data-fam-open-flyers ${!state.mfaVerified || !state.academicYearId ? 'disabled' : ''}>
                Volantes QR por lote
              </button>
              <button class="st-fam-btn" type="button" data-fam-open-import ${!state.mfaVerified ? 'disabled' : ''}>
                Importar desde Excel / CSV
              </button>
              <button class="st-fam-btn" type="button" data-fam-open-manual ${!state.mfaVerified ? 'disabled' : ''}>
                Registrar apoderado
              </button>
            </div>
          </div>

          <div class="st-fam-subbar">
            <div class="st-fam-persp" role="tablist" aria-label="Perspectiva del directorio familiar">
              <button class="st-fam-persp-btn is-active" type="button" role="tab" data-fam-view="students">
                Cobertura por estudiante <span class="st-fam-persp-badge" id="stFamBadgeStu">0</span>
              </button>
              <button class="st-fam-persp-btn" type="button" role="tab" data-fam-view="guardians">
                Familias y hermanos <span class="st-fam-persp-badge" id="stFamBadgeGua">0</span>
              </button>
            </div>

            <div class="st-fam-summary" aria-label="Indicadores de cobertura familiar">
              <div class="st-fam-summary-item"><strong id="stFamMetricCovered">0/0</strong><span>Con apoderado</span></div>
              <div class="st-fam-summary-item"><strong id="stFamMetricUncovered" class="is-warn">0</strong><span>Sin apoderado</span></div>
              <div class="st-fam-summary-item"><strong id="stFamMetricPortal">0</strong><span>Portal activo</span></div>
            </div>
          </div>

          <section class="st-fam-directory">
            <div class="st-fam-main">
              <div class="st-fam-main-head">
                <div>
                  <h2 id="stFamMainTitle">Cobertura familiar del padrón</h2>
                  <p id="stFamMainDesc"></p>
                </div>
                <span class="st-fam-count" id="stFamCount">0</span>
              </div>

              <div class="st-fam-filters">
                <input class="st-fam-input" id="stFamSearch" type="search" placeholder="Buscar estudiante, código, apoderado o celular…" value="${escapeHtml(state.search)}">
                <select class="st-fam-select" id="stFamSectionFilter" aria-label="Filtrar por sección">
                  <option value="ALL">Todas las secciones</option>
                  ${sectionOptionsHtml}
                </select>
                <select class="st-fam-select" id="stFamCoverageFilter" aria-label="Filtrar por cobertura">
                  <option value="ALL" ${state.coverageFilter === 'ALL' ? 'selected' : ''}>Todos los estados</option>
                  <option value="UNCOVERED" ${state.coverageFilter === 'UNCOVERED' ? 'selected' : ''}>Sin apoderado</option>
                  <option value="QR_PENDING" ${state.coverageFilter === 'QR_PENDING' ? 'selected' : ''}>Volante QR pendiente</option>
                  <option value="ACTIVE_PORTAL" ${state.coverageFilter === 'ACTIVE_PORTAL' ? 'selected' : ''}>Portal activo</option>
                </select>
                <button class="st-fam-btn is-sm" type="button" data-fam-reset-filters>Limpiar</button>
              </div>

              <div class="st-fam-list-head" id="stFamListHead" aria-hidden="true"></div>
              <ul class="st-fam-list" id="stFamList"></ul>
              <div class="st-fam-empty" id="stFamEmpty" hidden>No hay registros que coincidan con el filtro seleccionado.</div>
            </div>

            <aside class="st-fam-inspector" id="stFamInspector" aria-live="polite"></aside>
          </section>

          ${state.flyerBatches.length ? `
            <details class="st-fam-flyer-history">
              <summary>Lotes de volantes <span>${state.flyerBatches.length}</span></summary>
              <p class="st-fam-flyer-hint">Descarga el PDF original. Los códigos reemitidos o usados no vuelven a activarse.</p>
              <ul>
                ${state.flyerBatches.map(batch => `
                  <li>
                    <div>
                      <strong>${escapeHtml(batch.scopeLabel)}</strong>
                      <span>${escapeHtml(flyerPageCount(batch.generatedCount))} · Emitido ${escapeHtml(flyerDate(batch.issuedAt))} · Vence ${escapeHtml(flyerDate(batch.expiresAt))}</span>
                    </div>
                    <button type="button" class="st-fam-btn is-sm" data-fam-download-batch="${escapeHtml(batch.id)}">Descargar PDF</button>
                  </li>`).join('')}
              </ul>
              <p id="stFamFlyerDownloadStatus" class="st-fam-flyer-hint" role="status" hidden></p>
            </details>
          ` : ''}

          <div class="st-fam-note">
            <strong>Regla institucional (DEC-23):</strong> El Portal Familiar es 100 % de solo lectura sobre la asistencia detallada de los hijos vinculados. Cero autovinculación adivinando DNI o apellidos: únicamente volante QR criptográfico de un solo uso o alta autorizada por Administración.
          </div>

          <!-- DIÁLOGO 1: VOLANTES QR EN LOTE PDF -->
          <dialog class="st-fam-dialog is-wide st-fam-flyer-dialog" id="stFamFlyerDialog" aria-labelledby="stFamFlyerTitle">
            <form method="dialog" id="stFamFlyerForm">
              <div class="st-fam-dialog-head">
                <div>
                  <h3 id="stFamFlyerTitle">Volantes QR por lote</h3>
                  <p>${escapeHtml(state.academicYearName)} · Una hoja A4 por estudiante</p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamFlyerDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" id="stFamFlyerAlert" role="alert" hidden></div>
                <fieldset class="st-fam-flyer-filters" id="stFamFlyerFilters">
                  <div class="st-fam-field">
                    <label for="stFamFlyerLevel">Nivel</label>
                    <select class="st-fam-select" id="stFamFlyerLevel"></select>
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamFlyerGrade">Grado</label>
                    <select class="st-fam-select" id="stFamFlyerGrade"></select>
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamFlyerSection">Sección</label>
                    <select class="st-fam-select" id="stFamFlyerSection"></select>
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamFlyerMode">Activación familiar</label>
                    <select class="st-fam-select" id="stFamFlyerMode">
                      <option value="PENDING_ONLY">Pendientes de activar</option>
                      <option value="ALL_STUDENTS">Todos los estudiantes</option>
                    </select>
                  </div>
                </fieldset>
                <div id="stFamFlyerReview" hidden>
                  <p id="stFamFlyerCount" class="st-fam-flyer-count" role="status"></p>
                  <p id="stFamFlyerReplacements" class="st-fam-flyer-hint" hidden></p>
                  <div id="stFamFlyerStudents" class="st-fam-flyer-students" role="region" aria-label="Estudiantes incluidos en el lote" tabindex="0" hidden></div>
                </div>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamFlyerDialog">Cancelar</button>
                <button class="st-fam-btn is-primary" type="submit" id="stFamFlyerSubmit">Revisar lote</button>
              </div>
            </form>
          </dialog>

          <!-- DIÁLOGO 2: IMPORTACIÓN EXCEL / CSV -->
          <dialog class="st-fam-dialog is-wide" id="stFamImportDialog">
            <form method="dialog" id="stFamImportForm">
              <div class="st-fam-dialog-head">
                <div>
                  <h3>Importar apoderados desde Excel o CSV</h3>
                  <p>Vincula por código o documento exacto del estudiante y agrupa automáticamente a los hermanos bajo un mismo apoderado.</p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamImportDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" id="stFamImportAlert" role="alert" hidden></div>
                <div class="st-fam-subbar">
                  <input type="file" id="stFamImportFile" accept=".xlsx,.csv" aria-label="Seleccionar archivo Excel o CSV">
                  <button class="st-fam-btn is-sm" type="button" data-fam-sample-xlsx>Descargar plantilla Excel (.xlsx)</button>
                </div>
                <div id="stFamImportLoader" hidden></div>
                <details class="st-fam-import-mapping" id="stFamImportMapping" hidden>
                  <summary>Asignar columnas</summary>
                  <p id="stFamMappingStatus" role="status">Asigna los encabezados del archivo a estos campos.</p>
                  <fieldset class="st-fam-mapping-fields" id="stFamMappingFields" aria-describedby="stFamMappingStatus" disabled>
                    <legend>Columnas del archivo</legend>
                    <div class="st-fam-grid-2">
                      ${importMappingFields.map(([field, label]) => `
                        <div class="st-fam-field">
                          <label for="stFamMap-${field}">${label}</label>
                          <select class="st-fam-select" id="stFamMap-${field}" name="${field}">
                            <option value="">Sin asignar</option>
                          </select>
                          <span class="ik-sample-hint" data-fam-sample-for="${field}" hidden></span>
                        </div>
                      `).join('')}
                    </div>
                    <button class="st-fam-btn is-sm st-fam-mapping-review" type="button" id="stFamMappingReview">Revisar coincidencias</button>
                  </fieldset>
                </details>
                <div id="stFamImportPreviewBox" hidden></div>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamImportDialog">Cancelar</button>
                <button class="st-fam-btn is-primary" type="submit" id="stFamImportSubmit" disabled>Confirmar importación</button>
              </div>
            </form>
          </dialog>

          <!-- DIÁLOGO 3: ALTA PUNTUAL MANUAL -->
          <dialog class="st-fam-dialog" id="stFamManualDialog">
            <form method="dialog" id="stFamManualForm">
              <div class="st-fam-dialog-head">
                <div>
                  <h3>Registrar y vincular apoderado</h3>
                  <p>Para traslados o atención en secretaría. Puedes marcar varios hermanos en una sola operación.</p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamManualDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" id="stFamManualAlert" hidden></div>
                <div class="st-fam-grid-2">
                  <div class="st-fam-field">
                    <label for="stFamManGiven">Nombres del apoderado</label>
                    <input class="st-fam-input" id="stFamManGiven" required maxlength="100" placeholder="Ej. Carmen Rosa">
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamManFamily">Apellidos del apoderado</label>
                    <input class="st-fam-input" id="stFamManFamily" required maxlength="100" placeholder="Ej. Rojas Quispe">
                  </div>
                </div>
                <div class="st-fam-grid-2">
                  <div class="st-fam-field">
                    <label for="stFamManRel">Parentesco</label>
                    <select class="st-fam-select" id="stFamManRel">
                      <option value="Madre">Madre</option>
                      <option value="Padre">Padre</option>
                      <option value="Apoderado legal">Apoderado legal</option>
                    </select>
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamManPhone">Celular (+51)</label>
                    <input class="st-fam-input" id="stFamManPhone" required maxlength="25" placeholder="+51 987 654 321">
                  </div>
                </div>
                <div class="st-fam-field">
                  <label for="stFamManEmail">Correo electrónico (opcional si activará por QR)</label>
                  <input class="st-fam-input" id="stFamManEmail" type="email" maxlength="255" placeholder="apoderado@ejemplo.pe">
                </div>
                <div class="st-fam-field">
                  <label>Estudiantes a vincular (selecciona uno o más hermanos)</label>
                  <div class="st-fam-checklist" id="stFamManChecklist"></div>
                </div>
                <label class="st-fam-inline-check">
                  <input type="checkbox" id="stFamManPrimary" checked>
                  <span>Designar como contacto principal</span>
                </label>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamManualDialog">Cancelar</button>
                <button class="st-fam-btn is-primary" type="submit" id="stFamManualSubmit">Guardar vínculo</button>
              </div>
            </form>
          </dialog>

          <!-- DIÁLOGO 4: REVOCAR VÍNCULO -->
          <dialog class="st-fam-dialog" id="stFamRevokeDialog">
            <form method="dialog" id="stFamRevokeForm">
              <div class="st-fam-dialog-head">
                <div>
                  <h3>Revocar vínculo familiar</h3>
                  <p>El apoderado dejará de visualizar inmediatamente a este estudiante en su Portal Familiar.</p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamRevokeDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" id="stFamRevokeAlert" hidden></div>
                <div class="st-fam-note" id="stFamRevokeSummary"></div>
                <div class="st-fam-field">
                  <label for="stFamRevokeReason">Motivo de auditoría (mínimo 10 caracteres)</label>
                  <textarea class="st-fam-textarea" id="stFamRevokeReason" rows="3" minlength="10" maxlength="500" required placeholder="Indica el sustento institucional de la revocación…"></textarea>
                </div>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamRevokeDialog">Cancelar</button>
                <button class="st-fam-btn is-danger" type="submit" id="stFamRevokeSubmit">Confirmar revocación</button>
              </div>
            </form>
          </dialog>

          <dialog class="st-fam-dialog" id="stFamContactDialog" aria-labelledby="stFamContactTitle">
            <form method="dialog" id="stFamContactForm" autocomplete="off">
              <div class="st-fam-dialog-head">
                <div>
                  <h3 id="stFamContactTitle">Editar contacto</h3>
                  <p id="stFamContactGuardian"></p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamContactDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" role="alert" hidden></div>
                <div class="st-fam-grid-2">
                  <div class="st-fam-field">
                    <label for="stFamContactPhone">Celular (Perú +51)</label>
                    <input class="st-fam-input" id="stFamContactPhone" name="phone" type="tel" maxlength="25">
                  </div>
                  <div class="st-fam-field">
                    <label for="stFamContactEmail">Correo de contacto</label>
                    <input class="st-fam-input" id="stFamContactEmail" name="email" type="email" maxlength="255">
                  </div>
                </div>
                <div class="st-fam-field">
                  <label for="stFamContactLink">Estudiante para el contacto principal</label>
                  <select class="st-fam-select" id="stFamContactLink" name="linkId"></select>
                </div>
                <label class="st-fam-inline-check">
                  <input type="checkbox" id="stFamContactPrimary" name="isPrimaryContact" disabled>
                  <span>Marcar como contacto principal del estudiante seleccionado</span>
                </label>
                <div class="st-fam-field">
                  <label for="stFamContactReason">Motivo del cambio (mínimo 10 caracteres)</label>
                  <textarea class="st-fam-textarea" id="stFamContactReason" name="reason" rows="3" minlength="10" maxlength="500" required></textarea>
                </div>
                <label class="st-fam-inline-check">
                  <input type="checkbox" name="verified" required>
                  <span>Confirmo que verifiqué los datos con el apoderado.</span>
                </label>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamContactDialog">Cancelar</button>
                <button class="st-fam-btn is-primary" type="submit">Guardar cambios</button>
              </div>
            </form>
          </dialog>

          <dialog class="st-fam-dialog" id="stFamRevokeCodeDialog" aria-labelledby="stFamRevokeCodeTitle">
            <form method="dialog" id="stFamRevokeCodeForm" autocomplete="off">
              <div class="st-fam-dialog-head">
                <div>
                  <h3 id="stFamRevokeCodeTitle">Revocar código familiar</h3>
                  <p>El volante dejará de permitir nuevas activaciones.</p>
                </div>
                <button class="st-fam-btn is-sm" type="button" data-fam-close="stFamRevokeCodeDialog">Cerrar</button>
              </div>
              <div class="st-fam-dialog-body">
                <div class="st-fam-alert" role="alert" hidden></div>
                <dl class="st-fam-code-summary">
                  <div><dt>Estudiante</dt><dd id="stFamRevokeCodeStudent"></dd></div>
                  <div><dt>Código pendiente</dt><dd id="stFamRevokeCodeHint"></dd></div>
                </dl>
                <div class="st-fam-field">
                  <label for="stFamRevokeCodeReason">Motivo de revocación (mínimo 10 caracteres)</label>
                  <textarea class="st-fam-textarea" id="stFamRevokeCodeReason" name="reason" rows="3" minlength="10" maxlength="500" required></textarea>
                </div>
              </div>
              <div class="st-fam-dialog-foot">
                <button class="st-fam-btn" type="button" data-fam-close="stFamRevokeCodeDialog">Cancelar</button>
                <button class="st-fam-btn is-danger" type="submit">Revocar código</button>
              </div>
            </form>
          </dialog>
        </div>
      `;

      bindRenderedControls();
      updateListAndInspector();
    }

    function showFlyerAlert(message = '') {
      const alertEl = root.querySelector('#stFamFlyerAlert');
      alertEl.textContent = message;
      alertEl.hidden = !message;
    }

    function populateFlyerFilters(selectedSection) {
      const level = root.querySelector('#stFamFlyerLevel');
      const grade = root.querySelector('#stFamFlyerGrade');
      const section = root.querySelector('#stFamFlyerSection');
      function fill(select, allLabel, items, value) {
        const options = new Map(items);
        select.innerHTML = `<option value="">${allLabel}</option>` +
          Array.from(options, ([key, label]) =>
            `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`).join('');
        select.value = options.has(value) ? value : '';
      }
      fill(level, 'Todos los niveles', state.sections.map(s => [s.levelId, s.levelName]), selectedSection?.levelId ?? level.value);
      const levelSections = state.sections.filter(s => !level.value || s.levelId === level.value);
      fill(grade, 'Todos los grados', levelSections.map(s => [s.gradeId, level.value ? s.gradeName : s.levelName + ' · ' + s.gradeName]),
        selectedSection?.gradeId ?? grade.value);
      const gradeSections = levelSections.filter(s => !grade.value || s.gradeId === grade.value);
      fill(section, 'Todas las secciones', gradeSections.map(s => [s.id, grade.value ? s.sectionName : s.label]),
        selectedSection?.id ?? section.value);
    }

    function renderFlyerReview() {
      const review = state.flyerReview?.result;
      const count = review?.pageCount ?? 0;
      const area = root.querySelector('#stFamFlyerReview');
      const rows = root.querySelector('#stFamFlyerStudents');
      const replacements = root.querySelector('#stFamFlyerReplacements');
      const submit = root.querySelector('#stFamFlyerSubmit');
      area.hidden = !review;
      submit.disabled = !state.academicYearId || Boolean(review && count === 0);
      submit.textContent = review ? 'Generar y descargar PDF' : 'Revisar lote';
      rows.hidden = !count;
      replacements.hidden = true;
      if (!review) return;
      root.querySelector('#stFamFlyerCount').textContent = count
        ? flyerPageCount(count) + ' · ' + review.scopeLabel
        : 'No hay estudiantes que coincidan con estos filtros.';
      if (!count) return;

      const replaceCount = review.students.filter(student => student.replacesPendingCode).length;
      replacements.hidden = replaceCount === 0;
      replacements.textContent = replaceCount === 1
        ? 'El lote reemplazará un código pendiente.'
        : 'El lote reemplazará ' + replaceCount + ' códigos pendientes.';
      rows.innerHTML = `<table>
        <thead><tr><th scope="col">Estudiante</th><th scope="col">Código</th><th scope="col">Sección</th></tr></thead>
        <tbody>${review.students.map(student => `<tr>
          <th scope="row">${escapeHtml(student.studentName)}</th>
          <td>${escapeHtml(student.studentCode)}</td>
          <td>${escapeHtml(student.sectionLabel)}</td>
        </tr>`).join('')}</tbody></table>`;
    }

    function clearFlyerReview() {
      state.flyerReview = null;
      state.pendingFlyerKey = null;
      renderFlyerReview();
    }

    function openFlyersDialog() {
      const dialog = root.querySelector('#stFamFlyerDialog');
      if (!dialog || busy) return;
      const pending = state.pendingFlyerKey && state.flyerReview?.selection;
      const mode = root.querySelector('#stFamFlyerMode');
      if (pending && pending.academicYearId === state.academicYearId) {
        populateFlyerFilters({ id: pending.sectionId || '', levelId: pending.levelId || '', gradeId: pending.gradeId || '' });
        mode.value = pending.mode;
        renderFlyerReview();
        showFlyerAlert('Reintenta la descarga para recuperar el mismo lote.');
      } else {
        populateFlyerFilters(state.sections.find(s => s.id === state.sectionFilter));
        mode.value = 'PENDING_ONLY';
        showFlyerAlert();
        clearFlyerReview();
      }
      dialog.showModal();
    }

    async function submitFlyers(event) {
      event.preventDefault();
      if (busy || !state.academicYearId) return;
      const dialog = root.querySelector('#stFamFlyerDialog');
      const button = root.querySelector('#stFamFlyerSubmit');
      const filters = root.querySelector('#stFamFlyerFilters');
      const current = state.flyerReview;
      if (current && !current.result.pageCount) return;
      const selection = current?.selection ?? {
        academicYearId: state.academicYearId,
        levelId: root.querySelector('#stFamFlyerLevel').value || null,
        gradeId: root.querySelector('#stFamFlyerGrade').value || null,
        sectionId: root.querySelector('#stFamFlyerSection').value || null,
        mode: root.querySelector('#stFamFlyerMode').value,
      };
      showFlyerAlert();
      busy = true;
      button.disabled = filters.disabled = true;
      button.textContent = current ? 'Generando PDF…' : 'Revisando lote…';
      const path = '/api/v1/families/flyers' + (current ? '' : '/preview') + '?schoolId=' + encodeURIComponent(schoolId);
      const res = current
        ? await api(path, {
          method: 'POST',
          idempotencyKey: state.pendingFlyerKey ??= newUuid(),
          body: { ...selection, previewFingerprint: current.result.fingerprint },
        })
        : await api(path, { method: 'POST', body: selection });
      busy = false;
      if (disposed || res.aborted) return;
      filters.disabled = false;

      if (!res.ok || !res.data) {
        if (res.code === 'FLYER_PREVIEW_STALE' || res.code === 'IDEMPOTENCY_CONFLICT') clearFlyerReview();
        if (res.code === 'FLYER_PREVIEW_STALE') {
          dialog.close();
          state.banner = { tone: 'error', title: 'Revisa el lote de nuevo', body: res.message };
          await loadDirectory();
          return;
        }
        renderFlyerReview();
        showFlyerAlert(res.message || 'No pudimos obtener el lote. Intenta de nuevo.');
        return;
      }
      if (!current) {
        state.flyerReview = { selection, result: res.data };
        renderFlyerReview();
        return;
      }

      const batch = res.data.batch;
      if (res.data.pdfBase64) downloadBase64Pdf(doc, res.data.pdfBase64, batch?.fileName || 'volantes-familiares.pdf');
      state.banner = {
        tone: res.data.pdfBase64 ? 'success' : 'error',
        title: res.data.pdfBase64 ? 'PDF de volantes listo' : 'El PDF no se descargó',
        body: batch
          ? flyerPageCount(batch.generatedCount) + '. Puedes volver a descargar el archivo en Lotes de volantes.'
          : 'Revisa Lotes de volantes para consultar las descargas disponibles.',
      };
      clearFlyerReview();
      dialog.close();
      await loadDirectory();
    }

    function openManualDialog(preselectedStudentId, prefillGuardian) {
      const dlg = root.querySelector('#stFamManualDialog');
      const form = root.querySelector('#stFamManualForm');
      const checklist = root.querySelector('#stFamManChecklist');
      const alertEl = root.querySelector('#stFamManualAlert');
      if (!dlg || !form || !checklist) return;

      form.reset();
      if (alertEl) alertEl.hidden = true;
      state.pendingManualKey = newUuid();

      if (prefillGuardian) {
        root.querySelector('#stFamManGiven').value = prefillGuardian.givenNames || '';
        root.querySelector('#stFamManFamily').value = prefillGuardian.familyNames || '';
        root.querySelector('#stFamManPhone').value = prefillGuardian.phone || '';
        root.querySelector('#stFamManEmail').value = prefillGuardian.email || '';
      }

      const defaultId = preselectedStudentId || (state.viewMode === 'students' ? state.selectedId : '');
      checklist.innerHTML = state.students
        .map(
          (s) => `
          <label class="st-fam-check-item">
            <input type="checkbox" name="stFamStuPick" value="${escapeHtml(s.id)}" ${s.id === defaultId ? 'checked' : ''}>
            <span><strong>${escapeHtml(s.label)}</strong> · ${escapeHtml(s.code)} (${escapeHtml(s.sectionLabel.split('·')[0].trim())})</span>
          </label>`
        )
        .join('');

      dlg.showModal();
    }

    function openRevokeDialog(linkId) {
      const link = state.links.find((l) => l.id === linkId);
      const dlg = root.querySelector('#stFamRevokeDialog');
      if (!link || !dlg) return;
      const gua = getGuardian(link.guardianId);
      const stu = getStudent(link.studentId);
      state.revokeTargetLinkId = link.id;
      state.pendingRevokeKey = newUuid();

      root.querySelector('#stFamRevokeAlert').hidden = true;
      root.querySelector('#stFamRevokeReason').value = '';
      root.querySelector('#stFamRevokeSummary').innerHTML = `
        <strong>${escapeHtml(gua ? gua.displayName : 'Apoderado')}</strong> (${escapeHtml(link.relationship)})<br>
        Estudiante: <strong>${escapeHtml(stu ? `${stu.label} · ${stu.code}` : link.studentId)}</strong>
      `;
      dlg.showModal();
    }

    function updateContactPrimary() {
      const selection = root.querySelector('#stFamContactLink');
      const primary = root.querySelector('#stFamContactPrimary');
      primary.checked = selection.selectedOptions[0]?.dataset.primary === 'true';
      primary.disabled = !selection.value;
    }

    function openContactDialog(guardianId, preferredLinkId) {
      const guardian = getGuardian(guardianId);
      const dlg = root.querySelector('#stFamContactDialog');
      if (!state.mfaVerified || !guardian || !dlg) return;

      const form = dlg.querySelector('form');
      form.reset();
      showFormError(form, '');
      state.contactTarget = {
        id: guardian.id,
        version: guardian.version,
        phone: String(guardian.phone || '').trim(),
        email: String(guardian.email || '').trim().toLowerCase(),
      };
      dlg.querySelector('#stFamContactGuardian').textContent = guardian.displayName;
      dlg.querySelector('#stFamContactPhone').value = guardian.phone || '';
      dlg.querySelector('#stFamContactEmail').value = guardian.email || '';

      const selection = dlg.querySelector('#stFamContactLink');
      const availableLinks = activeLinksForGuardian(guardianId)
        .map((link) => ({ link, student: getStudent(link.studentId) }))
        .filter(({ student }) => student);
      selection.replaceChildren(new Option(
        availableLinks.length ? 'Selecciona al estudiante' : 'Sin estudiantes vinculados',
        ''
      ));
      for (const { link, student } of availableLinks) {
        const option = new Option(`${student.label} · ${student.code}`, link.id);
        option.dataset.primary = String(link.isPrimaryContact);
        option.dataset.version = String(link.version);
        selection.add(option);
      }
      if (availableLinks.some(({ link }) => link.id === preferredLinkId)) {
        selection.value = preferredLinkId;
      } else if (availableLinks.length === 1) {
        selection.value = availableLinks[0].link.id;
      }
      selection.disabled = availableLinks.length === 0;
      updateContactPrimary();
      dlg.showModal();
    }

    function openRevokeCodeDialog(studentId) {
      const student = getStudent(studentId);
      const dlg = root.querySelector('#stFamRevokeCodeDialog');
      if (!state.mfaVerified || !student?.pendingCodeId || !student.codeHint || !dlg) return;

      const form = dlg.querySelector('form');
      form.reset();
      showFormError(form, '');
      state.codeTarget = { id: student.pendingCodeId };
      dlg.querySelector('#stFamRevokeCodeStudent').textContent = `${student.label} · ${student.code}`;
      dlg.querySelector('#stFamRevokeCodeHint').textContent = student.codeHint;
      dlg.showModal();
    }

    function showFormError(form, message) {
      const alert = form.querySelector('[role="alert"]');
      alert.textContent = message;
      alert.hidden = !message;
    }

    async function submitFamilyDialog(form, target, path, method, body, title) {
      if (busy || !target) return;
      const request = JSON.stringify(body);
      if (target.request !== request || !target.idempotencyKey) {
        target.request = request;
        target.idempotencyKey = newUuid();
      }
      busy = true;
      showFormError(form, '');
      const controls = [...form.elements].filter((control) => !control.disabled);
      controls.forEach((control) => { control.disabled = true; });
      const res = await api(`${path}?schoolId=${encodeURIComponent(schoolId)}`, {
        method, body, idempotencyKey: target.idempotencyKey,
      });
      busy = false;
      if (disposed || res.aborted) return;
      controls.forEach((control) => { control.disabled = false; });
      if (!res.ok || res.data?.status !== 'OK') {
        if (res.code === 'IDEMPOTENCY_CONFLICT') target.idempotencyKey = null;
        showFormError(form, res.message || 'No pudimos confirmar el cambio.');
        if (res.status === 409 || res.status === 404) await loadDirectory();
        return;
      }
      form.closest('dialog').close();
      state.banner = { tone: 'success', title };
      await loadDirectory();
    }

    let famActiveLoader = null;
    let famImportSamples = {};
    let famLastPreview = null;
    const famMapStorageKey = `asistencia_v3_family_map_${schoolId}`;

    function clearFamLoader() {
      if (famActiveLoader) { famActiveLoader.stop(); famActiveLoader = null; }
      const slot = root.querySelector('#stFamImportLoader');
      if (slot) { slot.innerHTML = ''; slot.hidden = true; }
    }

    function showFamLoader(opts) {
      clearFamLoader();
      const slot = root.querySelector('#stFamImportLoader');
      if (!slot || typeof ImportKit === 'undefined') return;
      slot.hidden = false;
      famActiveLoader = ImportKit.createLoader(slot, opts);
    }

    function updateFamSampleHints() {
      const fields = root.querySelector('#stFamMappingFields');
      if (!fields) return;
      for (const select of fields.querySelectorAll('select')) {
        const hintEl = fields.querySelector(`[data-fam-sample-for="${select.name}"]`);
        if (!hintEl) continue;
        const hint = typeof ImportKit !== 'undefined' ? ImportKit.formatSampleHint(famImportSamples, select.value) : '';
        hintEl.textContent = hint;
        hintEl.hidden = !hint;
      }
    }

    function clearImportPreview() {
      const seq = ++importPreviewSeq;
      state.importCommit = null;
      state.pendingCommitKey = null;
      famLastPreview = null;
      clearFamLoader();
      renderImportPreview(null);
      return seq;
    }

    function resetImportSelection(hasFile = false) {
      state.importFile = null;
      famImportSamples = {};
      const alertEl = root.querySelector('#stFamImportAlert');
      if (alertEl) alertEl.hidden = true;
      const mapping = root.querySelector('#stFamImportMapping');
      if (mapping) {
        mapping.open = false;
        mapping.hidden = !hasFile;
        mapping.querySelector('fieldset').disabled = true;
        mapping.querySelector('#stFamMappingStatus').textContent = 'Leyendo los encabezados del archivo…';
      }
      return clearImportPreview();
    }

    function isCurrentImport(seq, dialog) {
      return !disposed && seq === importPreviewSeq && dialog?.isConnected && dialog.open;
    }

    function showImportHeaders(headers, suggestedMapping, samples) {
      famImportSamples = samples && typeof samples === 'object' ? samples : {};
      const saved = typeof ImportKit !== 'undefined' ? ImportKit.loadSavedMapping(famMapStorageKey, headers) : {};
      const merged = { ...suggestedMapping };
      for (const [k, v] of Object.entries(saved)) {
        if (!merged[k] && v) merged[k] = v;
      }
      const mapping = root.querySelector('#stFamImportMapping');
      const fields = mapping.querySelector('fieldset');
      let matchedTotal = 0;
      for (const select of fields.querySelectorAll('select')) {
        select.replaceChildren(new Option('Sin asignar', ''), ...headers.map((header) => new Option(header, header)));
        select.value = merged[select.name] || '';
        if (select.value) matchedTotal++;
      }
      fields.disabled = false;
      updateFamSampleHints();
      const automatic =
        (merged.studentCode || merged.studentDocument) &&
        (merged.guardianFullName || (merged.guardianGivenNames && merged.guardianFamilyNames)) &&
        (merged.guardianPhone || merged.guardianEmail || merged.guardianDocument);
      mapping.querySelector('#stFamMappingStatus').textContent = automatic
        ? `Se detectaron ${matchedTotal} columnas automáticamente. Puedes abrir «Asignar columnas» solo si deseas ajustar alguna.`
        : 'Asigna los encabezados del archivo a estos campos usando los ejemplos mostrados.';
      mapping.open = !automatic;
      return { automatic, effectiveMapping: merged };
    }

    async function requestImportPreview(columnMapping) {
      const form = root.querySelector('#stFamImportForm');
      const dialog = form?.closest('dialog');
      if (busy || !state.importFile || !dialog?.open) return;
      const seq = clearImportPreview();
      showFormError(form, '');
      const status = form.querySelector('#stFamMappingStatus');
      status.textContent = 'Revisando las coincidencias del archivo…';
      showFamLoader({
        title: 'Validando familias y detectando hermanos',
        subtitle: 'Cotejando códigos de estudiantes, agrupando hermanos y verificando contactos.',
        fileName: state.importFile.fileName,
        steps: ['Verificando códigos de alumnos', 'Agrupando hermanos por apoderado', 'Preparando vista previa'],
      });
      const body = columnMapping ? { ...state.importFile, columnMapping } : state.importFile;
      if (columnMapping && typeof ImportKit !== 'undefined') {
        const cleanToSave = {};
        for (const [k, v] of Object.entries(columnMapping)) if (v) cleanToSave[k] = v;
        if (Object.keys(cleanToSave).length) ImportKit.saveMapping(famMapStorageKey, cleanToSave);
      }
      const res = await api(`/api/v1/families/imports/preview?schoolId=${encodeURIComponent(schoolId)}`, { method: 'POST', body });
      clearFamLoader();
      if (!isCurrentImport(seq, dialog) || res.aborted) return;
      if (!res.ok || typeof res.data?.previewToken !== 'string') {
        status.textContent = 'Revisa la asignación de columnas.';
        dialog.querySelector('#stFamImportMapping').open = true;
        showFormError(form, res.message || 'No pudimos revisar el archivo.');
        return;
      }
      if (res.data.summary?.validLinks > 0) {
        state.importCommit = { ...body, previewToken: res.data.previewToken };
        state.pendingCommitKey = newUuid();
      }
      status.textContent = 'Vista previa actualizada.';
      famLastPreview = res.data;
      renderImportPreview(res.data);
    }

    function renderImportPreview(preview) {
      const box = root.querySelector('#stFamImportPreviewBox');
      const submitBtn = root.querySelector('#stFamImportSubmit');
      if (!box || !submitBtn) return;

      if (!preview) {
        box.hidden = true;
        box.innerHTML = '';
        submitBtn.disabled = true;
        return;
      }

      const s = preview.summary || { totalRows: 0, validLinks: 0, groupedGuardians: 0, siblingsDetected: 0, rejectedRows: 0 };
      const rows = Array.isArray(preview.rows) ? preview.rows : [];
      submitBtn.disabled = s.validLinks < 1;

      const rowsHtml = rows.map((r) => {
          const pillCls =
            r.status === 'REJECTED' ? 'is-err' : r.status === 'SIBLING_GROUP' ? 'is-sibling' : 'is-ok';
          return `
            <tr>
              <td>${Number(r.rowNumber)}</td>
              <td><strong>${escapeHtml(r.studentLabel)}</strong><br><span>${escapeHtml(r.studentCode)}</span></td>
              <td><strong>${escapeHtml(r.guardianDisplayName)}</strong><br><span>${escapeHtml(r.relationship)}${r.phone ? ` · ${escapeHtml(r.phone)}` : ''}</span></td>
              <td><span class="st-fam-imp-pill ${pillCls}">${escapeHtml(r.message)}</span></td>
            </tr>
          `;
        })
        .join('');

      const downloadRejectedHtml = Number(s.rejectedRows || 0) > 0
        ? `<div class="ik-review-tools" style="margin-top:10px;"><span class="ik-sample-hint" style="margin:0;">Las filas observadas no se guardarán; puedes descargarlas aparte para corregirlas luego.</span><button class="st-fam-btn is-sm" type="button" data-fam-download-rejected>Descargar observadas (.xlsx)</button></div>`
        : '';

      box.hidden = false;
      box.innerHTML = `
        <div class="st-fam-import-kpis">
          <div class="st-fam-import-kpi"><span>Vínculos listos</span><strong>${Number(s.validLinks)}</strong></div>
          <div class="st-fam-import-kpi"><span>Apoderados únicos</span><strong>${Number(s.groupedGuardians)}</strong></div>
          <div class="st-fam-import-kpi"><span>Familias con hermanos</span><strong>${Number(s.siblingsDetected)}</strong></div>
          <div class="st-fam-import-kpi"><span>Filas observadas</span><strong>${Number(s.rejectedRows)}</strong></div>
        </div>
        ${downloadRejectedHtml}
        <div class="st-fam-import-scroll" style="margin-top:12px;">
          <table class="st-fam-import-table">
            <thead>
              <tr><th>Fila</th><th>Estudiante</th><th>Apoderado</th><th>Resultado</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
    }

    function bindRenderedControls() {
      root.querySelectorAll('dialog').forEach((dlg) => {
        dlg.addEventListener('close', flushDeferredRender);
      });
      root.querySelector('#stFamContactLink')?.addEventListener('change', updateContactPrimary);
      const contactForm = root.querySelector('#stFamContactForm');
      const revokeCodeForm = root.querySelector('#stFamRevokeCodeForm');
      const importForm = root.querySelector('#stFamImportForm');
      for (const form of [contactForm, revokeCodeForm, importForm]) {
        form?.closest('dialog').addEventListener('cancel', (event) => {
          if (busy) event.preventDefault();
        });
      }
      contactForm?.closest('dialog').addEventListener('close', () => { state.contactTarget = null; });
      revokeCodeForm?.closest('dialog').addEventListener('close', () => { state.codeTarget = null; });
      importForm?.closest('dialog').addEventListener('close', () => resetImportSelection());

      contactForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const target = state.contactTarget;
        if (busy || !target || !state.mfaVerified) return;
        const data = new FormData(contactForm);
        const phone = String(data.get('phone') || '').trim();
        const email = String(data.get('email') || '').trim().toLowerCase();
        const phoneChanged = phone !== target.phone;
        const emailChanged = email !== target.email;
        if ((phoneChanged && !phone) || (emailChanged && !email)) {
          showFormError(contactForm, 'Ingresa un valor válido para el contacto que estás cambiando.');
          return;
        }
        const option = contactForm.querySelector('#stFamContactLink').selectedOptions[0];
        const isPrimaryContact = data.has('isPrimaryContact');
        const linkChanged = option?.value && isPrimaryContact !== (option.dataset.primary === 'true');
        if (!phoneChanged && !emailChanged && !linkChanged) {
          showFormError(contactForm, 'Modifica un dato de contacto antes de guardar.');
          return;
        }
        const body = {
          expectedVersion: target.version,
          reason: String(data.get('reason') || '').trim(),
          verified: data.has('verified'),
          ...(phoneChanged ? { phone } : {}),
          ...(emailChanged ? { email } : {}),
          ...(linkChanged ? { link: { id: option.value, expectedVersion: Number(option.dataset.version), isPrimaryContact } } : {}),
        };
        void submitFamilyDialog(contactForm, target, `/api/v1/families/guardians/${encodeURIComponent(target.id)}/contact`,
          'PATCH', body, 'Contacto actualizado');
      });

      revokeCodeForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const target = state.codeTarget;
        if (busy || !target || !state.mfaVerified) return;
        const body = { reason: String(new FormData(revokeCodeForm).get('reason') || '').trim() };
        void submitFamilyDialog(revokeCodeForm, target, `/api/v1/families/codes/${encodeURIComponent(target.id)}/revoke`,
          'POST', body, 'Código familiar revocado');
      });

      const searchEl = root.querySelector('#stFamSearch');
      if (searchEl) {
        searchEl.addEventListener('input', (e) => {
          state.search = e.target.value;
          updateListAndInspector();
        });
      }

      const secEl = root.querySelector('#stFamSectionFilter');
      if (secEl) {
        secEl.addEventListener('change', (e) => {
          state.sectionFilter = e.target.value;
          updateListAndInspector();
        });
      }

      const covEl = root.querySelector('#stFamCoverageFilter');
      if (covEl) {
        covEl.addEventListener('change', (e) => {
          state.coverageFilter = e.target.value;
          updateListAndInspector();
        });
      }

      root.querySelector('#stFamFlyerFilters')?.addEventListener('change', () => {
        populateFlyerFilters();
        clearFlyerReview();
        showFlyerAlert();
      });
      root.querySelector('#stFamFlyerDialog')?.addEventListener('cancel', event => {
        if (busy) event.preventDefault();
      });

      const fileInput = root.querySelector('#stFamImportFile');
      const mappingFields = root.querySelector('#stFamMappingFields');
      const mappingStatus = root.querySelector('#stFamMappingStatus');
      mappingFields?.addEventListener('change', () => {
        if (busy || !state.importFile) return;
        updateFamSampleHints();
        clearImportPreview();
        showFormError(importForm, '');
        mappingStatus.textContent = 'Revisa las coincidencias con las columnas seleccionadas.';
      });
      root.querySelector('#stFamMappingReview')?.addEventListener('click', () => {
        const mapping = Object.fromEntries(
          [...mappingFields.querySelectorAll('select')].map((select) => [select.name, select.value || null])
        );
        void requestImportPreview(mapping);
      });

      if (fileInput) {
        fileInput.addEventListener('change', async () => {
          const file = fileInput.files && fileInput.files[0];
          const dialog = fileInput.closest('dialog');
          const seq = resetImportSelection(Boolean(file));
          if (!file) return;

          try {
            showFamLoader({
              title: 'Analizando archivo de familias',
              subtitle: 'Verificando estructura segura y detectando columnas automáticamente.',
              fileName: file.name,
              steps: ['Leyendo archivo sin macros', 'Detectando columnas compatibles', 'Extrayendo muestras reales'],
            });
            const fileBase64 = await readFileAsBase64(file);
            if (!isCurrentImport(seq, dialog)) { clearFamLoader(); return; }
            const importFile = { fileName: file.name, fileBase64 };
            const res = await api(`/api/v1/families/imports/inspect?schoolId=${encodeURIComponent(schoolId)}`, {
              method: 'POST',
              body: importFile,
            });
            clearFamLoader();
            if (!isCurrentImport(seq, dialog) || res.aborted) return;
            if (!res.ok || !Array.isArray(res.data?.headers)) {
              mappingStatus.textContent = 'Selecciona otro archivo para leer sus columnas.';
              showFormError(importForm, res.message || 'No pudimos leer los encabezados del archivo.');
              return;
            }
            state.importFile = importFile;
            const { automatic, effectiveMapping } = showImportHeaders(res.data.headers, res.data.suggestedMapping || {}, res.data.samples || {});
            if (automatic) {
              await requestImportPreview(effectiveMapping);
            }
          } catch (err) {
            clearFamLoader();
            if (isCurrentImport(seq, dialog)) {
              mappingStatus.textContent = 'Selecciona otro archivo para leer sus columnas.';
              showFormError(importForm, err?.message || 'Error al leer el archivo.');
            }
          }
        });
      }

      root.querySelector('#stFamFlyerForm')?.addEventListener('submit', submitFlyers);

      if (importForm) {
        importForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (busy || !state.importCommit) return;
          busy = true;
          const btn = root.querySelector('#stFamImportSubmit');
          if (fileInput) fileInput.disabled = true;
          mappingFields.disabled = true;
          if (btn) btn.disabled = true;
          showFormError(importForm, '');
          showFamLoader({
            title: 'Confirmando vínculos familiares',
            subtitle: 'Agrupando hermanos, guardando contactos verificados y registrando auditoría.',
            fileName: state.importFile ? state.importFile.fileName : '',
            steps: ['Creando fichas de apoderados', 'Vinculando hermanos', 'Registrando auditoría'],
          });

          const res = await api(`/api/v1/families/imports/commit?schoolId=${encodeURIComponent(schoolId)}`, {
            method: 'POST',
            idempotencyKey: state.pendingCommitKey || newUuid(),
            body: state.importCommit,
          });
          clearFamLoader();
          busy = false;
          if (disposed || res.aborted) return;
          if (fileInput) fileInput.disabled = false;
          mappingFields.disabled = false;
          if (btn) btn.disabled = false;

          if (!res.ok || res.data?.status !== 'COMMITTED') {
            if (res.code === 'IDEMPOTENCY_CONFLICT') state.pendingCommitKey = newUuid();
            if (res.code === 'IMPORT_PREVIEW_STALE') {
              clearImportPreview();
              root.querySelector('#stFamImportMapping').open = true;
              mappingStatus.textContent = 'Vuelve a revisar las coincidencias para confirmar.';
            }
            showFormError(importForm, res.message || 'No pudimos confirmar la importación.');
            return;
          }

          const dlg = root.querySelector('#stFamImportDialog');
          if (dlg && dlg.open) dlg.close();
          resetImportSelection();
          state.banner = {
            tone: 'success',
            title: `Importación confirmada (${Number(res.data.importedLinks || 0)} vínculos procesados)`,
            body: 'Los hermanos del archivo quedaron agrupados automáticamente bajo la ficha de su apoderado.',
          };
          await loadDirectory();
        });
      }

      const manualForm = root.querySelector('#stFamManualForm');
      if (manualForm) {
        manualForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (busy) return;
          const alertEl = root.querySelector('#stFamManualAlert');
          const checked = [...root.querySelectorAll('input[name="stFamStuPick"]:checked')].map((i) => i.value);
          if (!checked.length) {
            alertEl.textContent = 'Selecciona al menos un estudiante para vincular.';
            alertEl.hidden = false;
            return;
          }

          busy = true;
          const btn = root.querySelector('#stFamManualSubmit');
          if (btn) btn.disabled = true;
          alertEl.hidden = true;

          const body = {
            givenNames: root.querySelector('#stFamManGiven').value.trim(),
            familyNames: root.querySelector('#stFamManFamily').value.trim(),
            relationship: root.querySelector('#stFamManRel').value,
            phone: root.querySelector('#stFamManPhone').value.trim(),
            email: root.querySelector('#stFamManEmail').value.trim(),
            isPrimaryContact: root.querySelector('#stFamManPrimary').checked,
            studentIds: checked,
          };

          const res = await api(`/api/v1/families/links?schoolId=${encodeURIComponent(schoolId)}`, {
            method: 'POST',
            idempotencyKey: state.pendingManualKey || newUuid(),
            body,
          });
          busy = false;
          if (btn) btn.disabled = false;

          if (!res.ok) {
            if (res.code === 'IDEMPOTENCY_CONFLICT') state.pendingManualKey = newUuid();
            alertEl.textContent = res.message;
            alertEl.hidden = false;
            return;
          }

          const dlg = root.querySelector('#stFamManualDialog');
          if (dlg && dlg.open) dlg.close();
          state.banner = {
            tone: 'success',
            title: 'Apoderado vinculado correctamente',
            body: `Se registraron ${Number(res.data.linkedCount || checked.length)} vínculo(s) verificados en la institución.`,
          };
          await loadDirectory();
        });
      }

      const revokeForm = root.querySelector('#stFamRevokeForm');
      if (revokeForm) {
        revokeForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (busy || !state.revokeTargetLinkId) return;
          const link = state.links.find((l) => l.id === state.revokeTargetLinkId);
          const alertEl = root.querySelector('#stFamRevokeAlert');
          if (!link) return;

          const reason = root.querySelector('#stFamRevokeReason').value.trim();
          if (reason.length < 10) {
            alertEl.textContent = 'El motivo de auditoría debe tener al menos 10 caracteres.';
            alertEl.hidden = false;
            return;
          }

          busy = true;
          const btn = root.querySelector('#stFamRevokeSubmit');
          if (btn) btn.disabled = true;
          alertEl.hidden = true;

          const res = await api(
            `/api/v1/families/links/${encodeURIComponent(link.id)}/revoke?schoolId=${encodeURIComponent(schoolId)}`,
            {
              method: 'POST',
              idempotencyKey: state.pendingRevokeKey || newUuid(),
              body: { expectedVersion: link.version, reason },
            }
          );
          busy = false;
          if (btn) btn.disabled = false;

          if (!res.ok) {
            if (res.code === 'IDEMPOTENCY_CONFLICT') state.pendingRevokeKey = newUuid();
            alertEl.textContent = res.message;
            alertEl.hidden = false;
            return;
          }

          const dlg = root.querySelector('#stFamRevokeDialog');
          if (dlg && dlg.open) dlg.close();
          state.revokeTargetLinkId = null;
          state.banner = {
            tone: 'success',
            title: 'Vínculo familiar revocado y auditado',
            body: 'El acceso de lectura sobre este estudiante fue retirado de inmediato.',
          };
          await loadDirectory();
        });
      }
    }

    function onRootClick(event) {
      const retry = event.target.closest('[data-fam-retry]');
      if (retry) {
        loadDirectory();
        return;
      }

      const dismiss = event.target.closest('[data-fam-dismiss-banner]');
      if (dismiss) {
        state.banner = null;
        safeRender();
        return;
      }

      const closeBtn = event.target.closest('[data-fam-close]');
      if (closeBtn) {
        if (busy && closeBtn.dataset.famClose === 'stFamFlyerDialog') return;
        const dialogId = closeBtn.dataset.famClose;
        if (busy && ['stFamContactDialog', 'stFamRevokeCodeDialog', 'stFamImportDialog'].includes(dialogId)) return;
        const dlg = root.querySelector(`#${dialogId}`);
        if (dlg && dlg.open) dlg.close();
        return;
      }

      const viewBtn = event.target.closest('[data-fam-view]');
      if (viewBtn) {
        state.viewMode = viewBtn.dataset.famView === 'guardians' ? 'guardians' : 'students';
        updateListAndInspector();
        return;
      }

      const resetBtn = event.target.closest('[data-fam-reset-filters]');
      if (resetBtn) {
        state.search = '';
        state.sectionFilter = 'ALL';
        state.coverageFilter = 'ALL';
        const s = root.querySelector('#stFamSearch');
        const sec = root.querySelector('#stFamSectionFilter');
        const cov = root.querySelector('#stFamCoverageFilter');
        if (s) s.value = '';
        if (sec) sec.value = 'ALL';
        if (cov) cov.value = 'ALL';
        updateListAndInspector();
        return;
      }

      const rowBtn = event.target.closest('[data-fam-row]');
      if (rowBtn) {
        state.selectedId = rowBtn.dataset.famRow;
        updateListAndInspector();
        return;
      }

      const openFlyers = event.target.closest('[data-fam-open-flyers]');
      if (openFlyers) {
        openFlyersDialog();
        return;
      }

      const openImp = event.target.closest('[data-fam-open-import]');
      if (openImp) {
        if (busy) return;
        const dlg = root.querySelector('#stFamImportDialog');
        const fileEl = root.querySelector('#stFamImportFile');
        if (fileEl) fileEl.value = '';
        resetImportSelection();
        if (dlg) dlg.showModal();
        return;
      }

      const sampleXlsxBtn = event.target.closest('[data-fam-sample-xlsx]');
      if (sampleXlsxBtn) {
        if (typeof ImportKit !== 'undefined') {
          ImportKit.downloadXlsx(
            doc,
            'plantilla_familias_apoderados_2026.xlsx',
            'Familias2026',
            ['codigo_estudiante', 'nombres_apoderado', 'apellidos_apoderado', 'celular', 'correo', 'dni_apoderado', 'parentesco', 'principal'],
            [
              ['EST-2026-001', 'Rosa Elena', 'Quispe Huamán', '+51 987654321', 'rosa.quispe@correo.pe', '40112233', 'Madre', 'Sí'],
              ['EST-2026-002', 'Rosa Elena', 'Quispe Huamán', '+51 987654321', 'rosa.quispe@correo.pe', '40112233', 'Madre', 'Sí'],
            ]
          );
        } else {
          downloadSampleCsv(doc);
        }
        return;
      }

      const dlFamRejected = event.target.closest('[data-fam-download-rejected]');
      if (dlFamRejected && famLastPreview && typeof ImportKit !== 'undefined') {
        const badRows = (famLastPreview.rows || []).filter((r) => r.status === 'REJECTED');
        if (badRows.length) {
          ImportKit.downloadXlsx(
            doc,
            'filas_observadas_familias.xlsx',
            'Observadas',
            ['fila', 'codigo_estudiante', 'apoderado', 'parentesco', 'celular', 'motivo_observacion'],
            badRows.map((r) => [
              String(r.rowNumber || ''),
              r.studentCode || '',
              r.guardianDisplayName || '',
              r.relationship || '',
              r.phone || '',
              r.message || 'Fila observada',
            ])
          );
        }
        return;
      }

      const openMan = event.target.closest('[data-fam-open-manual]');
      if (openMan) {
        openManualDialog();
        return;
      }

      const manStu = event.target.closest('[data-fam-manual-stu]');
      if (manStu) {
        openManualDialog(manStu.dataset.famManualStu);
        return;
      }

      const addSib = event.target.closest('[data-fam-add-sibling]');
      if (addSib) {
        const gua = getGuardian(addSib.dataset.famAddSibling);
        if (gua) openManualDialog('', gua);
        return;
      }

      const editContact = event.target.closest('[data-fam-edit-contact]');
      if (editContact) {
        openContactDialog(editContact.dataset.famEditContact, editContact.dataset.famContactLink);
        return;
      }

      const revokeCode = event.target.closest('[data-fam-revoke-code]');
      if (revokeCode) {
        openRevokeCodeDialog(revokeCode.dataset.famRevokeCode);
        return;
      }

      const batchButton = event.target.closest('[data-fam-download-batch]');
      if (batchButton) {
        const batch = state.flyerBatches.find(item => item.id === batchButton.dataset.famDownloadBatch);
        if (!batch) return;
        const status = root.querySelector('#stFamFlyerDownloadStatus');
        batchButton.disabled = true;
        status.hidden = false;
        status.textContent = 'Preparando la descarga…';
        api('/api/v1/families/flyers/' + encodeURIComponent(batch.id) + '/pdf?schoolId=' + encodeURIComponent(schoolId), { pdf: true })
          .then(res => {
            if (disposed || res.aborted) return;
            batchButton.disabled = false;
            status.textContent = res.ok ? 'PDF original listo para descargar.' : res.message;
            if (res.ok) downloadPdf(doc, res.data, batch.fileName);
          });
        return;
      }

      const singleFlyer = event.target.closest('[data-fam-single-flyer]');
      if (singleFlyer && !busy) {
        const studentId = singleFlyer.dataset.famSingleFlyer;
        const stu = getStudent(studentId);
        const idempotencyKey = state.pendingSingleFlyerKeys.get(studentId) || newUuid();
        state.pendingSingleFlyerKeys.set(studentId, idempotencyKey);
        busy = true;
        singleFlyer.disabled = true;
        api(`/api/v1/families/flyers?schoolId=${encodeURIComponent(schoolId)}`, {
          method: 'POST',
          idempotencyKey,
          body: { studentId, mode: 'ALL_STUDENTS' },
        }).then(async (res) => {
          busy = false;
          if (disposed || res.aborted) return;
          if (!res.ok) {
            if (res.code === 'IDEMPOTENCY_CONFLICT') state.pendingSingleFlyerKeys.delete(studentId);
            state.banner = { tone: 'error', title: 'No se pudo emitir el volante', body: res.message };
            safeRender();
            return;
          }
          state.pendingSingleFlyerKeys.delete(studentId);
          if (!res.data?.pdfBase64) {
            state.banner = {
              tone: 'error',
              title: 'El PDF del volante no está disponible',
              body: res.data?.batch ? 'Descarga el archivo desde Lotes de volantes.' : 'Emite un volante nuevo para obtener su PDF.',
            };
            await loadDirectory();
            return;
          }
          downloadBase64Pdf(doc, res.data.pdfBase64, res.data.batch?.fileName || 'volante-familiar.pdf');
          state.banner = {
            tone: 'success',
            title: `Volante QR descargado para ${stu ? stu.label : 'el estudiante'}`,
            body: 'Puedes recuperar el PDF original en Lotes de volantes.',
          };
          await loadDirectory();
        });
        return;
      }

      const revBtn = event.target.closest('[data-fam-revoke]');
      if (revBtn) {
        openRevokeDialog(revBtn.dataset.famRevoke);
      }
    }

    root.addEventListener('click', onRootClick);
    loadDirectory();

    return {
      reload() {
        return loadDirectory();
      },
      dispose() {
        disposed = true;
        abortCtrl.abort();
        root.removeEventListener('click', onRootClick);
        root.querySelectorAll('dialog[open]').forEach((d) => d.close());
      },
    };
  }

  return { mount };
})();
