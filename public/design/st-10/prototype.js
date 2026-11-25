(function () {
  'use strict';

  /* Estudiantes con rótulos institucionales sintéticos (cero nombres reales de menores) */
  const INITIAL_STUDENTS = [
    {
      id: 'stu-0101',
      code: 'EST-2026-0101',
      label: 'Estudiante 0101',
      sectionId: 'sec-pri-1a',
      sectionLabel: '1.° Grado · Sección A · Primaria Mañana',
      qrCode: 'MPB-4R8K-19',
      qrUsed: true,
    },
    {
      id: 'stu-0102',
      code: 'EST-2026-0102',
      label: 'Estudiante 0102',
      sectionId: 'sec-pri-1a',
      sectionLabel: '1.° Grado · Sección A · Primaria Mañana',
      qrCode: 'MPB-7K4X-92',
      qrUsed: false,
    },
    {
      id: 'stu-0201',
      code: 'EST-2026-0201',
      label: 'Estudiante 0201',
      sectionId: 'sec-pri-2a',
      sectionLabel: '2.° Grado · Sección A · Primaria Mañana',
      qrCode: 'MPB-9M2P-44',
      qrUsed: true,
    },
    {
      id: 'stu-0202',
      code: 'EST-2026-0202',
      label: 'Estudiante 0202',
      sectionId: 'sec-pri-2a',
      sectionLabel: '2.° Grado · Sección A · Primaria Mañana',
      qrCode: 'MPB-3T6N-81',
      qrUsed: false,
    },
    {
      id: 'stu-0301',
      code: 'EST-2026-0301',
      label: 'Estudiante 0301',
      sectionId: 'sec-sec-1a',
      sectionLabel: '1.° Año · Sección A · Secundaria Tarde',
      qrCode: 'MPB-5W9C-27',
      qrUsed: true,
    },
    {
      id: 'stu-0302',
      code: 'EST-2026-0302',
      label: 'Estudiante 0302',
      sectionId: 'sec-sec-3b',
      sectionLabel: '3.° Año · Sección B · Secundaria Tarde',
      qrCode: 'MPB-8L3F-65',
      qrUsed: false,
    },
    {
      id: 'stu-0303',
      code: 'EST-2026-0303',
      label: 'Estudiante 0303',
      sectionId: 'sec-sec-3b',
      sectionLabel: '3.° Año · Sección B · Secundaria Tarde',
      qrCode: 'MPB-2H7V-50',
      qrUsed: true,
    },
  ];

  /* Adultos ficticios (apoderados) */
  const INITIAL_GUARDIANS = [
    {
      id: 'gua-01',
      displayName: 'Carmen Rojas Quispe',
      phone: '+51 987 412 309',
      email: 'carmen.rojas@ejemplo.pe',
      portalActive: true,
    },
    {
      id: 'gua-02',
      displayName: 'Héctor Vargas Soto',
      phone: '+51 994 820 115',
      email: 'hector.vargas@ejemplo.pe',
      portalActive: true,
    },
    {
      id: 'gua-03',
      displayName: 'Lucía Paredes Huamán',
      phone: '+51 976 503 842',
      email: 'lucia.paredes@ejemplo.pe',
      portalActive: true,
    },
    {
      id: 'gua-04',
      displayName: 'Jorge Condori Ramos',
      phone: '+51 965 219 770',
      email: '',
      portalActive: false,
    },
  ];

  const INITIAL_LINKS = [
    { id: 'lnk-01', guardianId: 'gua-01', studentId: 'stu-0101', relationship: 'Madre', isPrimary: true, status: 'ACTIVE' },
    { id: 'lnk-02', guardianId: 'gua-01', studentId: 'stu-0301', relationship: 'Madre', isPrimary: true, status: 'ACTIVE' },
    { id: 'lnk-03', guardianId: 'gua-02', studentId: 'stu-0101', relationship: 'Padre', isPrimary: false, status: 'ACTIVE' },
    { id: 'lnk-04', guardianId: 'gua-03', studentId: 'stu-0201', relationship: 'Madre', isPrimary: true, status: 'ACTIVE' },
    { id: 'lnk-05', guardianId: 'gua-04', studentId: 'stu-0303', relationship: 'Apoderado legal', isPrimary: true, status: 'ACTIVE' },
  ];

  const state = {
    students: structuredClone(INITIAL_STUDENTS),
    guardians: structuredClone(INITIAL_GUARDIANS),
    links: structuredClone(INITIAL_LINKS),
    viewMode: 'students', // 'students' | 'guardians'
    selectedId: 'stu-0101',
    search: '',
    sectionFilter: 'ALL',
    coverageFilter: 'ALL',
    excelImported: false,
    revokeTargetLinkId: null,
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'AP';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  /* Geometría limpia de matriz QR determinista para vista previa del volante */
  function buildDeterministicQrSvg(seedText) {
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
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

  function randomActivationCode() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const pick = (n) =>
      Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `MPB-${pick(4)}-${pick(2)}`;
  }

  function activeLinksForStudent(studentId) {
    return state.links.filter((l) => l.studentId === studentId && l.status === 'ACTIVE');
  }

  function activeLinksForGuardian(guardianId) {
    return state.links.filter((l) => l.guardianId === guardianId && l.status === 'ACTIVE');
  }

  function getStudent(id) {
    return state.students.find((s) => s.id === id) || null;
  }

  function getGuardian(id) {
    return state.guardians.find((g) => g.id === id) || null;
  }

  function showToast(msg) {
    const el = $('famToast');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    el.textContent = msg;
    el.classList.remove('is-fading');
    el.hidden = false;
    state.toastTimer = setTimeout(() => {
      el.classList.add('is-fading');
      setTimeout(() => {
        el.hidden = true;
        el.classList.remove('is-fading');
      }, 300);
    }, 4400);
  }

  function updateMetrics() {
    const coveredStudents = state.students.filter(
      (s) => activeLinksForStudent(s.id).length > 0
    ).length;
    const uncovered = state.students.length - coveredStudents;
    const activeGuardians = state.guardians.filter(
      (g) => activeLinksForGuardian(g.id).length > 0
    );
    const portalActive = activeGuardians.filter((g) => g.portalActive).length;
    const phonesReady = activeGuardians.filter((g) => Boolean(g.phone)).length;

    $('metricCovered').textContent = `${coveredStudents}/${state.students.length}`;
    $('metricUncovered').textContent = String(uncovered);
    $('metricPortalActive').textContent = String(portalActive);
    $('metricPhones').textContent = String(phonesReady);
    $('studentCountBadge').textContent = String(state.students.length);
    $('guardianCountBadge').textContent = String(activeGuardians.length);
  }

  function studentMatchesFilters(stu) {
    if (state.sectionFilter !== 'ALL' && stu.sectionId !== state.sectionFilter) return false;
    const links = activeLinksForStudent(stu.id);
    const guardians = links.map((l) => getGuardian(l.guardianId)).filter(Boolean);
    const hasActivePortal = guardians.some((g) => g.portalActive);

    if (state.coverageFilter === 'UNCOVERED' && links.length > 0) return false;
    if (state.coverageFilter === 'QR_PENDING' && hasActivePortal) return false;
    if (state.coverageFilter === 'ACTIVE_PORTAL' && !hasActivePortal) return false;

    const q = state.search.trim().toLowerCase();
    if (q) {
      const guardianText = guardians.map((g) => `${g.displayName} ${g.phone} ${g.email}`).join(' ');
      const hay = `${stu.label} ${stu.code} ${stu.sectionLabel} ${stu.qrCode} ${guardianText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function guardianMatchesFilters(gua) {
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
      const stuText = students.map((s) => `${s.label} ${s.code} ${s.sectionLabel}`).join(' ');
      const hay = `${gua.displayName} ${gua.phone} ${gua.email} ${stuText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderDirectory() {
    updateMetrics();
    const listEl = $('famList');
    const emptyEl = $('famEmpty');
    const headRow = $('listHeaderRow');

    if (state.viewMode === 'students') {
      $('listHeadingTitle').textContent = 'Cobertura familiar del padrón';
      $('listHeadingDesc').textContent =
        'Revisa qué estudiantes ya tienen apoderado verificado y quiénes requieren volante QR de activación.';
      headRow.innerHTML =
        '<span>Estudiante y sección</span><span>Apoderados vinculados</span><span>Acceso familiar</span><span></span>';

      const items = state.students.filter(studentMatchesFilters);
      $('listCountLabel').textContent =
        items.length === 1 ? '1 estudiante' : `${items.length} estudiantes`;

      if (!items.length) {
        listEl.innerHTML = '';
        emptyEl.hidden = false;
        renderInspector(null);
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
          const guardians = links.map((l) => ({
            link: l,
            guardian: getGuardian(l.guardianId),
          })).filter((x) => x.guardian);

          const hasPortal = guardians.some((x) => x.guardian.portalActive);

          const linkedHtml = guardians.length
            ? guardians
                .map(
                  ({ link, guardian }) =>
                    `<span class="linked-line"><strong>${escapeHtml(guardian.displayName)}</strong><span class="rel-chip">${escapeHtml(link.relationship)}</span></span>`
                )
                .join('')
            : '<span class="uncovered-tag">Sin apoderado vinculado</span>';

          const accessHtml = hasPortal
            ? '<span class="status status-active">Portal activo</span>'
            : `<span class="qr-pill">QR: ${escapeHtml(stu.qrCode)}</span>`;

          const primaryGuardian = guardians.find((x) => x.link.isPrimary)?.guardian || guardians[0]?.guardian;

          return `
            <li>
              <button class="fam-row${selected ? ' is-selected' : ''}" type="button" data-select-row="${escapeHtml(stu.id)}" aria-pressed="${selected ? 'true' : 'false'}">
                <span class="row-person">
                  <span class="fam-avatar ${guardians.length ? '' : 'is-uncovered'}" aria-hidden="true">${escapeHtml(stu.code.slice(-2))}</span>
                  <span class="row-copy">
                    <span class="row-name">${escapeHtml(stu.label)} · ${escapeHtml(stu.code)}</span>
                    <span class="row-meta-sub">${escapeHtml(stu.sectionLabel)}</span>
                  </span>
                </span>
                <span class="linked-stack">${linkedHtml}</span>
                <span class="access-col">
                  ${accessHtml}
                  ${primaryGuardian?.phone ? `<span class="phone-micro">${escapeHtml(primaryGuardian.phone)}</span>` : ''}
                </span>
                <svg class="icon row-arrow" aria-hidden="true"><use href="#right"/></svg>
              </button>
            </li>
          `;
        })
        .join('');

      renderStudentInspector(getStudent(state.selectedId));
    } else {
      $('listHeadingTitle').textContent = 'Familias y hermanos vinculados';
      $('listHeadingDesc').textContent =
        'Un mismo apoderado agrupa automáticamente a varios hermanos bajo una sola cuenta de consulta.';
      headRow.innerHTML =
        '<span>Apoderado y contacto</span><span>Hijos vinculados</span><span>Cuenta familiar</span><span></span>';

      const items = state.guardians.filter(guardianMatchesFilters);
      $('listCountLabel').textContent =
        items.length === 1 ? '1 apoderado' : `${items.length} apoderados`;

      if (!items.length) {
        listEl.innerHTML = '';
        emptyEl.hidden = false;
        renderInspector(null);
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
                ? `<span class="linked-line"><strong>${escapeHtml(stu.label)}</strong><span class="rel-chip">${escapeHtml(stu.sectionLabel.split('·')[0].trim())}</span></span>`
                : '';
            })
            .join('');

          return `
            <li>
              <button class="fam-row${selected ? ' is-selected' : ''}" type="button" data-select-row="${escapeHtml(gua.id)}" aria-pressed="${selected ? 'true' : 'false'}">
                <span class="row-person">
                  <span class="fam-avatar is-guardian" aria-hidden="true">${escapeHtml(initialsOf(gua.displayName))}</span>
                  <span class="row-copy">
                    <span class="row-name">${escapeHtml(gua.displayName)}</span>
                    <span class="row-meta-sub">${escapeHtml(gua.phone || 'Sin celular')}${gua.email ? ` · ${escapeHtml(gua.email)}` : ''}</span>
                  </span>
                </span>
                <span class="linked-stack">
                  ${links.length > 1 ? `<span class="sibling-chip">${links.length} hermanos vinculados</span>` : ''}
                  ${childrenHtml}
                </span>
                <span class="access-col">
                  ${gua.portalActive ? '<span class="status status-active">Portal activo</span>' : '<span class="qr-pill">Pendiente activar QR</span>'}
                </span>
                <svg class="icon row-arrow" aria-hidden="true"><use href="#right"/></svg>
              </button>
            </li>
          `;
        })
        .join('');

      renderGuardianInspector(getGuardian(state.selectedId));
    }
  }

  function renderInspector(contentHtml) {
    const empty = $('inspectorEmpty');
    const body = $('inspectorBody');
    if (!contentHtml) {
      empty.hidden = false;
      body.hidden = true;
      body.innerHTML = '';
      return;
    }
    empty.hidden = true;
    body.hidden = false;
    body.innerHTML = contentHtml;
  }

  function renderStudentInspector(stu) {
    if (!stu) {
      renderInspector(null);
      return;
    }
    const links = activeLinksForStudent(stu.id);
    const guardians = links
      .map((l) => ({ link: l, guardian: getGuardian(l.guardianId) }))
      .filter((x) => x.guardian);

    const guardiansHtml = guardians.length
      ? `<ul class="guardian-cards">${guardians
          .map(
            ({ link, guardian }) => `
          <li class="guardian-card">
            <div class="guardian-card-top">
              <div>
                <strong>${escapeHtml(guardian.displayName)}</strong>
                <span class="rel-chip">${escapeHtml(link.relationship)}</span>
              </div>
              ${link.isPrimary ? '<span class="primary-badge">Contacto principal</span>' : ''}
            </div>
            <div class="guardian-contact-lines">
              <span>Celular: ${escapeHtml(guardian.phone || 'No registrado')}</span>
              <span>Correo: ${escapeHtml(guardian.email || 'Activación vía volante QR')}</span>
            </div>
            <div class="guardian-card-foot">
              <span>${guardian.portalActive ? 'Portal activo (solo lectura)' : 'Aún no escanea volante QR'}</span>
              <button class="link-danger-inline" type="button" data-revoke-link="${escapeHtml(link.id)}">Revocar vínculo</button>
            </div>
          </li>`
          )
          .join('')}</ul>`
      : `<p class="inspector-muted">Este estudiante aún no tiene apoderado vinculado. Entrega el volante QR de arriba o regístralo manualmente.</p>`;

    renderInspector(`
      <div class="insp-head">
        <h3>${escapeHtml(stu.label)}</h3>
        <p>${escapeHtml(stu.code)} · ${escapeHtml(stu.sectionLabel)}</p>
      </div>

      <section class="qr-ticket-card" aria-label="Volante QR familiar del estudiante">
        <div class="qr-ticket-top">
          <h4>Volante QR de activación familiar</h4>
          <span class="rel-chip">${stu.qrUsed ? 'Usado' : 'Disponible'}</span>
        </div>
        <div class="qr-ticket-body">
          <div class="mini-qr-box">${buildDeterministicQrSvg(stu.qrCode)}</div>
          <div class="qr-ticket-info">
            <span class="qr-code-mono">${escapeHtml(stu.qrCode)}</span>
            <p>${stu.qrUsed ? 'Ya fue escaneado. Puedes generar otro código si un segundo apoderado necesita vincularse.' : 'El padre escanea este código en su celular y queda vinculado sin trámites manuales.'}</p>
          </div>
        </div>
        <div class="qr-ticket-actions">
          <button class="button button-secondary btn-sm" type="button" data-preview-flyer="${escapeHtml(stu.id)}">Ver volante imprimible</button>
          <button class="button button-secondary btn-sm" type="button" data-regen-qr="${escapeHtml(stu.id)}">Nuevo código</button>
        </div>
      </section>

      <section class="insp-section">
        <div class="insp-section-head">
          <h4>Apoderados autorizados (${guardians.length})</h4>
          <button class="link-inline" type="button" data-link-student="${escapeHtml(stu.id)}">+ Vincular otro</button>
        </div>
        ${guardiansHtml}
      </section>
    `);
  }

  function renderGuardianInspector(gua) {
    if (!gua) {
      renderInspector(null);
      return;
    }
    const links = activeLinksForGuardian(gua.id);
    const childrenCards = links
      .map((link) => {
        const stu = getStudent(link.studentId);
        if (!stu) return '';
        return `
          <li class="guardian-card">
            <div class="guardian-card-top">
              <div>
                <strong>${escapeHtml(stu.label)} · ${escapeHtml(stu.code)}</strong>
                <span class="rel-chip">${escapeHtml(link.relationship)}</span>
              </div>
              ${link.isPrimary ? '<span class="primary-badge">Contacto principal</span>' : ''}
            </div>
            <div class="guardian-contact-lines">
              <span>${escapeHtml(stu.sectionLabel)}</span>
            </div>
            <div class="guardian-card-foot">
              <span>Consulta autorizada de Puerta y Aula</span>
              <button class="link-danger-inline" type="button" data-revoke-link="${escapeHtml(link.id)}">Revocar vínculo</button>
            </div>
          </li>
        `;
      })
      .join('');

    renderInspector(`
      <div class="insp-head">
        <h3>${escapeHtml(gua.displayName)}</h3>
        <p>${escapeHtml(gua.phone || 'Sin celular')} ${gua.email ? `· ${escapeHtml(gua.email)}` : ''}</p>
      </div>

      <section class="insp-section" style="border-top:0; margin-top:14px; padding-top:0;">
        <div class="insp-section-head">
          <h4>Hijos vinculados (${links.length})</h4>
        </div>
        <ul class="guardian-cards">${childrenCards}</ul>
      </section>

      <section class="insp-section">
        <div class="insp-section-head"><h4>Estado para Portal y Fase 2</h4></div>
        <p class="inspector-muted">
          ${gua.portalActive ? 'Cuenta activa en el Portal Familiar (100 % solo lectura al detalle de sus hijos).' : 'Datos precargados; activará su contraseña al escanear el volante QR de cualquiera de sus hijos.'}
          ${gua.phone ? ` Celular ${escapeHtml(gua.phone)} listo para vincular avisos en Fase 2.` : ''}
        </p>
      </section>
    `);
  }

  function openQrBatchModal(studentIdForPreview) {
    const stu = getStudent(studentIdForPreview) || state.students.find((s) => !s.qrUsed) || state.students[0];
    if (stu) {
      $('qrBatchScope').value = stu.sectionId;
      $('flyerStudentLabel').textContent = `${stu.label} · ${stu.code}`;
      $('flyerSectionLabel').textContent = stu.sectionLabel;
      $('flyerManualCode').textContent = stu.qrCode;
      $('flyerQrSvg').innerHTML = buildDeterministicQrSvg(stu.qrCode);
    }
    updateQrBatchSummary();
    $('qrBatchDialog').showModal();
  }

  function updateQrBatchSummary() {
    const scope = $('qrBatchScope').value;
    const mode = $('qrBatchFilter').value;
    const inScope = state.students.filter((s) => scope === 'ALL' || s.sectionId === scope);
    const targetList =
      mode === 'PENDING_ONLY'
        ? inScope.filter((s) => {
            const links = activeLinksForStudent(s.id);
            return !links.some((l) => getGuardian(l.guardianId)?.portalActive);
          })
        : inScope;

    const previewStu = targetList[0] || inScope[0];
    if (previewStu) {
      $('flyerStudentLabel').textContent = `${previewStu.label} · ${previewStu.code}`;
      $('flyerSectionLabel').textContent = previewStu.sectionLabel;
      $('flyerManualCode').textContent = previewStu.qrCode;
      $('flyerQrSvg').innerHTML = buildDeterministicQrSvg(previewStu.qrCode);
    }

    $('qrBatchSummary').innerHTML = `
      <strong>${targetList.length} ${targetList.length === 1 ? 'volante listo' : 'volantes listos'} para descargar en PDF</strong>
      <span>Formato A4 cortable (4 volantes por hoja). Cada código es criptográfico y de un solo uso para evitar que terceros se vinculen adivinando datos.</span>
    `;
    $('qrBatchSubmitLabel').textContent = `Descargar PDF (${targetList.length} volantes)`;
  }

  function openManualModal(preselectedStudentId) {
    $('manualGuardianForm').reset();
    $('manualFormAlert').hidden = true;
    const checklist = $('manStudentsChecklist');
    checklist.innerHTML = state.students
      .map((s) => {
        const checked = preselectedStudentId ? s.id === preselectedStudentId : s.id === state.selectedId;
        return `
          <label class="stu-pick-item">
            <input type="checkbox" name="manStudent" value="${escapeHtml(s.id)}" ${checked ? 'checked' : ''}>
            <span><strong>${escapeHtml(s.label)}</strong> · ${escapeHtml(s.code)} (${escapeHtml(s.sectionLabel.split('·')[0].trim())})</span>
          </label>
        `;
      })
      .join('');
    $('manualGuardianDialog').showModal();
  }

  function openRevokeModal(linkId) {
    const link = state.links.find((l) => l.id === linkId && l.status === 'ACTIVE');
    if (!link) return;
    const gua = getGuardian(link.guardianId);
    const stu = getStudent(link.studentId);
    state.revokeTargetLinkId = link.id;
    $('revokeLinkAlert').hidden = true;
    $('revokeLinkReason').value = '';
    $('revokeLinkSummary').innerHTML = `
      <div><dt>Apoderado</dt><dd>${escapeHtml(gua ? gua.displayName : link.guardianId)}</dd></div>
      <div><dt>Parentesco</dt><dd>${escapeHtml(link.relationship)}</dd></div>
      <div><dt>Estudiante</dt><dd>${escapeHtml(stu ? `${stu.label} · ${stu.code}` : link.studentId)}</dd></div>
    `;
    $('revokeLinkDialog').showModal();
  }

  function switchPerspective(mode) {
    state.viewMode = mode;
    $('viewByStudentBtn').classList.toggle('is-active', mode === 'students');
    $('viewByStudentBtn').setAttribute('aria-selected', String(mode === 'students'));
    $('viewByGuardianBtn').classList.toggle('is-active', mode === 'guardians');
    $('viewByGuardianBtn').setAttribute('aria-selected', String(mode === 'guardians'));
    renderDirectory();
  }

  function applyUrlState() {
    const params = new URLSearchParams(window.location.search);
    const estado = (params.get('estado') || 'normal').toLowerCase();

    if (estado === 'sin-permisos') {
      $('famWorkspace').hidden = true;
      $('headingActions').hidden = true;
      $('blockingTitle').textContent = 'Acceso exclusivo para Administración';
      $('blockingDesc').textContent =
        'Solo un Administrador vigente puede consultar apoderados, generar volantes familiares o revocar vínculos (HTTP 403).';
      $('blockingState').hidden = false;
      return;
    }

    if (estado === 'error') {
      $('famWorkspace').hidden = true;
      $('blockingTitle').textContent = 'No pudimos cargar los vínculos familiares';
      $('blockingDesc').textContent =
        'Ocurrió un problema de conexión con el servidor. Inténtalo nuevamente.';
      const btn = $('blockingPrimaryBtn');
      btn.textContent = 'Volver a intentar';
      btn.hidden = false;
      btn.onclick = () => {
        window.location.search = '';
      };
      $('blockingState').hidden = false;
      return;
    }

    if (estado === 'vacio') {
      state.guardians = [];
      state.links = [];
      renderDirectory();
      return;
    }

    if (estado === 'sin-apoderado') {
      state.coverageFilter = 'UNCOVERED';
      $('coverageFilter').value = 'UNCOVERED';
    }

    if (estado === 'familias') {
      switchPerspective('guardians');
      return;
    }

    renderDirectory();

    if (estado === 'volantes-qr') {
      openQrBatchModal('stu-0102');
    } else if (estado === 'importar-excel') {
      $('excelImportDialog').showModal();
    } else if (estado === 'registrar') {
      openManualModal('stu-0102');
    } else if (estado === 'revocar') {
      openRevokeModal('lnk-01');
    }
  }

  function bindEvents() {
    $('menuButton').addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      $('sidebarBackdrop').hidden = !open;
      $('menuButton').setAttribute('aria-expanded', String(open));
    });

    $('sidebarBackdrop').addEventListener('click', () => {
      document.body.classList.remove('nav-open');
      $('sidebarBackdrop').hidden = true;
      $('menuButton').setAttribute('aria-expanded', 'false');
    });

    $('settingsToggle').addEventListener('click', () => {
      const expanded = $('settingsToggle').getAttribute('aria-expanded') === 'true';
      $('settingsToggle').setAttribute('aria-expanded', String(!expanded));
      $('settingsChildren').hidden = expanded;
    });

    $('viewByStudentBtn').addEventListener('click', () => switchPerspective('students'));
    $('viewByGuardianBtn').addEventListener('click', () => switchPerspective('guardians'));

    $('famSearchInput').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderDirectory();
    });

    $('sectionFilter').addEventListener('change', (e) => {
      state.sectionFilter = e.target.value;
      renderDirectory();
    });

    $('coverageFilter').addEventListener('change', (e) => {
      state.coverageFilter = e.target.value;
      renderDirectory();
    });

    $('resetFamFiltersBtn').addEventListener('click', () => {
      state.search = '';
      state.sectionFilter = 'ALL';
      state.coverageFilter = 'ALL';
      $('famSearchInput').value = '';
      $('sectionFilter').value = 'ALL';
      $('coverageFilter').value = 'ALL';
      renderDirectory();
    });

    $('famList').addEventListener('click', (e) => {
      const row = e.target.closest('[data-select-row]');
      if (!row) return;
      state.selectedId = row.dataset.selectRow;
      renderDirectory();
    });

    $('famInspector').addEventListener('click', (e) => {
      const flyerBtn = e.target.closest('[data-preview-flyer]');
      if (flyerBtn) {
        openQrBatchModal(flyerBtn.dataset.previewFlyer);
        return;
      }

      const regenBtn = e.target.closest('[data-regen-qr]');
      if (regenBtn) {
        const stu = getStudent(regenBtn.dataset.regenQr);
        if (stu) {
          stu.qrCode = randomActivationCode();
          stu.qrUsed = false;
          renderDirectory();
          showToast(`Nuevo código familiar ${stu.qrCode} generado para ${stu.label}.`);
        }
        return;
      }

      const linkBtn = e.target.closest('[data-link-student]');
      if (linkBtn) {
        openManualModal(linkBtn.dataset.linkStudent);
        return;
      }

      const revBtn = e.target.closest('[data-revoke-link]');
      if (revBtn) openRevokeModal(revBtn.dataset.revokeLink);
    });

    $('openQrBatchBtn').addEventListener('click', () => openQrBatchModal());
    $('openExcelBtn').addEventListener('click', () => $('excelImportDialog').showModal());
    $('openManualBtn').addEventListener('click', () => openManualModal());

    $('qrBatchScope').addEventListener('change', updateQrBatchSummary);
    $('qrBatchFilter').addEventListener('change', updateQrBatchSummary);

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = $(btn.dataset.closeDialog);
        if (dlg && dlg.open) dlg.close();
      });
    });

    $('qrBatchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      $('qrBatchDialog').close();
      showToast('PDF de volantes QR familiares generado y listo para entregar por salón.');
    });

    $('excelImportForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.excelImported) {
        state.excelImported = true;
        const gSilvia = {
          id: 'gua-imp-01',
          displayName: 'Silvia Quispe Huamán',
          phone: '+51 984 310 220',
          email: 'silvia.quispe@ejemplo.pe',
          portalActive: false,
        };
        const gRaul = {
          id: 'gua-imp-02',
          displayName: 'Raúl Mendoza Soto',
          phone: '+51 991 402 118',
          email: '',
          portalActive: false,
        };
        state.guardians.push(gSilvia, gRaul);
        state.links.push(
          { id: `lnk-${Date.now()}-1`, guardianId: gSilvia.id, studentId: 'stu-0102', relationship: 'Madre', isPrimary: true, status: 'ACTIVE' },
          { id: `lnk-${Date.now()}-2`, guardianId: gSilvia.id, studentId: 'stu-0302', relationship: 'Madre', isPrimary: true, status: 'ACTIVE' },
          { id: `lnk-${Date.now()}-3`, guardianId: gRaul.id, studentId: 'stu-0202', relationship: 'Padre', isPrimary: true, status: 'ACTIVE' }
        );
        $('confirmExcelBtn').disabled = true;
        $('confirmExcelBtn').textContent = 'Vínculos ya importados';
      }
      $('excelImportDialog').close();
      renderDirectory();
      showToast('3 vínculos importados con éxito (2 hermanos agrupados en una misma familia).');
    });

    $('manualGuardianForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const given = $('manGiven').value.trim();
      const family = $('manFamily').value.trim();
      const relation = $('manRelation').value;
      const phone = $('manPhone').value.trim();
      const email = $('manEmail').value.trim().toLowerCase();
      const isPrimary = $('manPrimary').checked;
      const studentIds = Array.from(
        document.querySelectorAll('input[name="manStudent"]:checked')
      ).map((c) => c.value);
      const alertEl = $('manualFormAlert');

      if (!given || !family || !phone) {
        $('manualFormAlertText').textContent = 'Completa nombres, apellidos y celular del apoderado.';
        alertEl.hidden = false;
        return;
      }
      if (!studentIds.length) {
        $('manualFormAlertText').textContent = 'Selecciona al menos un estudiante para vincular.';
        alertEl.hidden = false;
        return;
      }

      const newGua = {
        id: `gua-${Date.now()}`,
        displayName: `${given} ${family}`,
        phone,
        email,
        portalActive: false,
      };
      state.guardians.unshift(newGua);
      studentIds.forEach((stuId, idx) => {
        state.links.push({
          id: `lnk-${Date.now()}-${idx}`,
          guardianId: newGua.id,
          studentId: stuId,
          relationship: relation,
          isPrimary,
          status: 'ACTIVE',
        });
      });

      $('manualGuardianDialog').close();
      renderDirectory();
      showToast(`${newGua.displayName} vinculado a ${studentIds.length} estudiante(s).`);
    });

    $('revokeLinkForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const reason = $('revokeLinkReason').value.trim();
      if (reason.length < 10) {
        $('revokeLinkAlertText').textContent = 'Escribe un motivo de al menos 10 caracteres.';
        $('revokeLinkAlert').hidden = false;
        return;
      }
      const target = state.links.find((l) => l.id === state.revokeTargetLinkId);
      if (target) target.status = 'REVOKED';
      $('revokeLinkDialog').close();
      renderDirectory();
      showToast('Vínculo familiar revocado de inmediato y registrado en auditoría.');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    applyUrlState();
  });
})();
