(function () {
  'use strict';

  const SCHOOL_TODAY = '2026-03-02';

  const ROLE_LABELS = {
    ADMIN: 'Administrador',
    TEACHER: 'Docente',
    CONTROL_STAFF: 'Control de puerta',
    GUARDIAN: 'Apoderado',
  };

  /* Nombres ficticios de personal adulto (cero datos reales de menores) */
  const INITIAL_ACCOUNTS = [
    {
      id: 'acc-admin-01',
      displayName: 'Elena Mendoza Vargas',
      email: 'direccion@colegio.edu.pe',
      roles: ['ADMIN'],
      active: true,
      mfaEnabled: true,
      version: 3,
    },
    {
      id: 'acc-doc-01',
      displayName: 'Rosa Morales Paredes',
      email: 'rosa.morales@colegio.edu.pe',
      roles: ['TEACHER'],
      active: true,
      mfaEnabled: true,
      version: 2,
    },
    {
      id: 'acc-doc-02',
      displayName: 'Carlos Salazar Quispe',
      email: 'carlos.salazar@colegio.edu.pe',
      roles: ['TEACHER', 'CONTROL_STAFF'],
      active: true,
      mfaEnabled: false,
      version: 1,
    },
    {
      id: 'acc-doc-03',
      displayName: 'Patricia Huamán Castro',
      email: 'patricia.huaman@colegio.edu.pe',
      roles: ['TEACHER', 'GUARDIAN'],
      active: true,
      mfaEnabled: false,
      version: 2,
    },
    {
      id: 'acc-gate-01',
      displayName: 'Luis Rojas Peña',
      email: 'luis.rojas@colegio.edu.pe',
      roles: ['CONTROL_STAFF'],
      active: true,
      mfaEnabled: false,
      version: 2,
    },
    {
      id: 'acc-doc-04',
      displayName: 'Jorge Torres Condori',
      email: 'jorge.torres@colegio.edu.pe',
      roles: ['TEACHER'],
      active: true,
      mfaEnabled: false,
      version: 1,
    },
    {
      id: 'acc-susp-01',
      displayName: 'Miguel Cárdenas Flores',
      email: 'miguel.cardenas@colegio.edu.pe',
      roles: ['CONTROL_STAFF'],
      active: false,
      mfaEnabled: false,
      version: 5,
    },
  ];

  const INITIAL_INVITATIONS = [
    {
      id: 'inv-01',
      email: 'carmen.prado@colegio.edu.pe',
      displayName: 'Carmen Prado Quispe',
      roles: ['CONTROL_STAFF'],
      hoursRemaining: 64,
      createdAt: '2026-03-01 16:30',
      linkPreview: 'https://colegio.local/access?mode=invite#token=inv-un-solo-uso-72h',
    },
    {
      id: 'inv-02',
      email: 'hector.lujan@colegio.edu.pe',
      displayName: 'Héctor Luján Ramos',
      roles: ['TEACHER'],
      hoursRemaining: 41,
      createdAt: '2026-02-28 19:15',
      linkPreview: 'https://colegio.local/access?mode=invite#token=inv-un-solo-uso-41h',
    },
  ];

  const state = {
    accounts: structuredClone(INITIAL_ACCOUNTS),
    invitations: structuredClone(INITIAL_INVITATIONS),
    selectedAccountId: 'acc-doc-01',
    roleFilter: 'ALL',
    statusFilter: 'ALL',
    searchQuery: '',
    sessionMfaVerified: true,
    simulateVersionConflict: false,
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initialsOf(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'PS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getAccountById(id) {
    return state.accounts.find((a) => a.id === id) || null;
  }

  function showToast(message) {
    const el = $('staffToast');
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    el.textContent = message;
    el.classList.remove('is-fading');
    el.hidden = false;
    state.toastTimer = setTimeout(() => {
      el.classList.add('is-fading');
      setTimeout(() => {
        el.hidden = true;
        el.classList.remove('is-fading');
      }, 300);
    }, 4500);
  }

  function setBanner(kind, title, desc, actionLabel, onAction) {
    const banner = $('staffBanner');
    if (!title) {
      banner.hidden = true;
      return;
    }
    banner.className = 'staff-banner' + (kind ? ` is-${kind}` : '');
    $('staffBannerTitle').textContent = title;
    $('staffBannerDesc').textContent = desc;
    const btn = $('staffBannerAction');
    if (actionLabel) {
      btn.textContent = actionLabel;
      btn.hidden = false;
      btn.onclick = onAction || null;
    } else {
      btn.hidden = true;
      btn.onclick = null;
    }
    banner.hidden = false;
  }

  function updateMetrics() {
    const active = state.accounts.filter((a) => a.active);
    $('metricActive').textContent = String(active.length);
    $('metricTeachers').textContent = String(active.filter((a) => a.roles.includes('TEACHER')).length);
    $('metricGate').textContent = String(active.filter((a) => a.roles.includes('CONTROL_STAFF')).length);
    $('metricAdmins').textContent = String(active.filter((a) => a.roles.includes('ADMIN')).length);
    $('metricInvites').textContent = String(state.invitations.length);
  }

  function renderMfaChip() {
    const chip = $('mfaSessionChip');
    const label = $('mfaSessionLabel');
    if (state.sessionMfaVerified) {
      chip.classList.remove('is-missing');
      label.textContent = 'MFA verificado';
    } else {
      chip.classList.add('is-missing');
      label.textContent = 'Sin verificación MFA';
    }
  }

  function getFilteredAccounts() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.accounts.filter((acc) => {
      if (state.roleFilter !== 'ALL' && !acc.roles.includes(state.roleFilter)) return false;
      if (state.statusFilter === 'ACTIVE' && !acc.active) return false;
      if (state.statusFilter === 'SUSPENDED' && acc.active) return false;
      if (q) {
        const hay = `${acc.displayName} ${acc.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function roleTagClass(role) {
    if (role === 'ADMIN') return 'is-admin';
    if (role === 'TEACHER') return 'is-teacher';
    if (role === 'CONTROL_STAFF') return 'is-gate';
    return 'is-guardian';
  }

  function renderAccountsList() {
    const list = $('accountsList');
    const empty = $('accountsEmpty');
    const invBlock = $('invitationsBlock');
    const listWrap = $('accountsListWrap');

    if (state.statusFilter === 'INVITES') {
      listWrap.hidden = true;
      invBlock.hidden = false;
      $('accountsCountLabel').textContent =
        state.invitations.length === 1 ? '1 invitación' : `${state.invitations.length} invitaciones`;
      renderInvitations();
      return;
    }

    listWrap.hidden = false;
    const filtered = getFilteredAccounts();
    $('accountsCountLabel').textContent =
      filtered.length === 1 ? '1 cuenta' : `${filtered.length} cuentas`;

    if (filtered.length === 0) {
      list.innerHTML = '';
      empty.hidden = false;
      if (state.accounts.length === 0) {
        $('accountsEmptyTitle').textContent = 'Aún no hay personal registrado';
        $('accountsEmptyDesc').textContent =
          'Invita a tus docentes, personal de control de puerta o administradores para que activen su cuenta.';
        $('clearFiltersBtn').textContent = 'Invitar personal';
        $('clearFiltersBtn').onclick = () => openInviteDialog();
      } else {
        $('accountsEmptyTitle').textContent = 'Sin coincidencias';
        $('accountsEmptyDesc').textContent =
          'No hay personal que coincida con el filtro seleccionado.';
        $('clearFiltersBtn').textContent = 'Restablecer filtros';
        $('clearFiltersBtn').onclick = resetFilters;
      }
    } else {
      empty.hidden = true;
      if (!filtered.some((a) => a.id === state.selectedAccountId)) {
        state.selectedAccountId = filtered[0].id;
      }

      list.innerHTML = filtered
        .map((acc) => {
          const selected = acc.id === state.selectedAccountId;
          const avatarClass = !acc.active
            ? 'is-suspended'
            : acc.roles.includes('ADMIN')
              ? 'is-admin'
              : acc.roles.includes('CONTROL_STAFF') && !acc.roles.includes('TEACHER')
                ? 'is-gate'
                : '';

          const roleBadges = acc.roles
            .map(
              (r) =>
                `<span class="role-tag ${roleTagClass(r)}">${escapeHtml(ROLE_LABELS[r] || r)}</span>`
            )
            .join('');

          const statusHtml = acc.active
            ? '<span class="status status-active">Activa</span>'
            : '<span class="status status-inactive">Suspendida</span>';

          let mfaHtml = '';
          if (acc.mfaEnabled) {
            mfaHtml = '<span class="mfa-micro is-ok">MFA activo</span>';
          } else if (acc.roles.includes('ADMIN')) {
            mfaHtml = '<span class="mfa-micro is-warn">MFA requerido</span>';
          }

          return `
            <li>
              <button class="staff-row${selected ? ' is-selected' : ''}" type="button" data-select-account="${escapeHtml(acc.id)}" aria-pressed="${selected ? 'true' : 'false'}">
                <span class="row-person">
                  <span class="staff-avatar ${avatarClass}" aria-hidden="true">${escapeHtml(initialsOf(acc.displayName))}</span>
                  <span class="row-copy">
                    <span class="row-name">${escapeHtml(acc.displayName)}</span>
                    <span class="row-email">${escapeHtml(acc.email)}</span>
                  </span>
                </span>
                <span class="role-badges-wrap">${roleBadges}</span>
                <span class="row-security-col">
                  ${statusHtml}
                  ${mfaHtml}
                </span>
                <svg class="icon row-arrow" aria-hidden="true"><use href="#right"/></svg>
              </button>
            </li>
          `;
        })
        .join('');
    }

    invBlock.hidden = state.invitations.length === 0;
    renderInvitations();
    renderInspector();
  }

  function renderInvitations() {
    const list = $('invitationsList');
    $('invitationsCountLabel').textContent =
      state.invitations.length === 1 ? '1 pendiente' : `${state.invitations.length} pendientes`;

    if (state.invitations.length === 0) {
      list.innerHTML = '<li class="inspector-muted">No hay invitaciones pendientes.</li>';
      return;
    }

    list.innerHTML = state.invitations
      .map((inv) => {
        const rolesHtml = inv.roles
          .map(
            (r) =>
              `<span class="role-tag ${roleTagClass(r)}">${escapeHtml(ROLE_LABELS[r] || r)}</span>`
          )
          .join('');
        return `
          <li class="invite-row">
            <div class="invite-meta">
              <strong>${escapeHtml(inv.displayName)} · ${escapeHtml(inv.email)}</strong>
              <span>Emitida ${escapeHtml(inv.createdAt)} · Vence en ${inv.hoursRemaining} h</span>
            </div>
            <div class="role-badges-wrap">${rolesHtml}</div>
            <div class="invite-actions">
              <button class="button button-secondary btn-xs" type="button" data-copy-invite="${escapeHtml(inv.id)}">Copiar enlace</button>
              <button class="button button-quiet btn-xs" type="button" data-cancel-invite="${escapeHtml(inv.id)}">Anular</button>
            </div>
          </li>
        `;
      })
      .join('');
  }

  function describeCapabilities(acc) {
    if (!acc.active) {
      return [
        'Cuenta suspendida: todas sus sesiones quedaron cerradas de inmediato y no puede registrar en puerta ni en aula.',
      ];
    }

    const lines = [];
    if (acc.roles.includes('ADMIN')) {
      lines.push(
        'Configura estructura, horarios, padrón y personal; supervisa Puerta y Aula en vivo, aprueba justificaciones y descarga reportes Excel/PDF.'
      );
    }
    if (acc.roles.includes('TEACHER')) {
      lines.push(
        'Asistencia en aula: al iniciar sesión ve automáticamente los salones disponibles del día y pulsa Iniciar (máximo 1 lista abierta a la vez).'
      );
    }
    if (acc.roles.includes('CONTROL_STAFF')) {
      lines.push(
        'Control de puerta: al iniciar sesión ve automáticamente la puerta del día configurada por el colegio y pulsa Iniciar para escanear.'
      );
    }
    if (lines.length === 0) {
      lines.push('Sin roles operativos de personal activos en el colegio.');
    }
    return lines;
  }

  function renderInspector() {
    const acc = getAccountById(state.selectedAccountId);
    const empty = $('inspectorEmpty');
    const body = $('inspectorBody');

    if (!acc) {
      empty.hidden = false;
      body.hidden = true;
      return;
    }

    empty.hidden = true;
    body.hidden = false;

    const avatar = $('inspAvatar');
    avatar.textContent = initialsOf(acc.displayName);
    avatar.className =
      'staff-avatar is-large' +
      (!acc.active
        ? ' is-suspended'
        : acc.roles.includes('ADMIN')
          ? ' is-admin'
          : acc.roles.includes('CONTROL_STAFF') && !acc.roles.includes('TEACHER')
            ? ' is-gate'
            : '');

    $('inspName').textContent = acc.displayName;
    $('inspEmail').textContent = acc.email;
    $('inspVersion').textContent = `v${acc.version}`;

    const statusPill = $('inspStatusPill');
    statusPill.textContent = acc.active ? 'Activa' : 'Suspendida';
    statusPill.className = acc.active ? 'status status-active' : 'status status-inactive';

    const mfaPill = $('inspMfaPill');
    if (acc.mfaEnabled) {
      mfaPill.textContent = 'MFA activo';
      mfaPill.className = 'mfa-pill';
    } else if (acc.roles.includes('ADMIN')) {
      mfaPill.textContent = 'MFA obligatorio pendiente';
      mfaPill.className = 'mfa-pill is-pending';
    } else {
      mfaPill.textContent = 'Sin MFA';
      mfaPill.className = 'mfa-pill is-neutral';
    }

    $('quickSuspendLabel').textContent = acc.active ? 'Suspender acceso' : 'Reactivar cuenta';

    $('inspEffectiveList').innerHTML = describeCapabilities(acc)
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('');

    $('inspRoles').innerHTML = acc.roles
      .map(
        (r) =>
          `<span class="role-tag ${roleTagClass(r)}">${escapeHtml(ROLE_LABELS[r] || r)}</span>`
      )
      .join('');

    $('inspGuardianNote').hidden = !acc.roles.includes('GUARDIAN');

    $('inspSecurityCopy').textContent = acc.roles.includes('ADMIN')
      ? 'El rol Administrador exige verificación en dos pasos (MFA) para cambios sensibles. Si suspendes esta cuenta, sus sesiones se cierran al instante.'
      : 'Al retirar un rol o suspender la cuenta, el servidor bloquea de inmediato cualquier nuevo escaneo o cierre en puerta y aula.';
  }

  function resetFilters() {
    state.roleFilter = 'ALL';
    state.statusFilter = 'ALL';
    state.searchQuery = '';
    $('staffSearchInput').value = '';
    $('staffStatusFilter').value = 'ALL';
    document.querySelectorAll('[data-role-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.roleFilter === 'ALL');
    });
    renderAccountsList();
  }

  function openInviteDialog() {
    $('inviteForm').reset();
    $('inviteFormAlert').hidden = true;
    $('inviteSuccessBox').hidden = true;
    $('submitInviteBtn').disabled = false;
    $('inviteDialog').showModal();
  }

  function openEditAccountDialog(accountId, presetActive) {
    const acc = getAccountById(accountId || state.selectedAccountId);
    if (!acc) return;

    $('editAccountForm').dataset.accountId = acc.id;
    $('editAccountSubtitle').textContent = `${acc.displayName} (${acc.email})`;
    $('editVersionLabel').textContent = `Versión: v${acc.version}`;
    const targetActive = typeof presetActive === 'boolean' ? presetActive : acc.active;
    $('editAccountActive').value = String(targetActive);
    $('suspendHint').hidden = targetActive;
    $('editAccountReason').value = '';
    $('editReasonCounter').textContent = '0 / 10 caracteres mínimos';

    document.querySelectorAll('input[name="editRole"]').forEach((cb) => {
      cb.checked = acc.roles.includes(cb.value);
    });

    const alertEl = $('editAccountAlert');
    const alertText = $('editAccountAlertText');
    if (!state.sessionMfaVerified) {
      alertText.innerHTML =
        '<strong>Verificación MFA requerida (403)</strong><p>Para modificar roles debes verificar tu código de segundo factor (MFA) en tu sesión.</p>';
      alertEl.hidden = false;
      $('submitEditAccountBtn').disabled = true;
    } else if (state.simulateVersionConflict) {
      alertText.innerHTML =
        `<strong>Edición concurrente detectada (409)</strong><p>Otro administrador actualizó esta cuenta a v${acc.version + 1} mientras la editabas. Revisa los datos antes de guardar.</p>`;
      alertEl.hidden = false;
      $('submitEditAccountBtn').disabled = false;
    } else {
      alertEl.hidden = true;
      $('submitEditAccountBtn').disabled = false;
    }

    $('editAccountDialog').showModal();
  }

  function applyUrlState() {
    const params = new URLSearchParams(window.location.search);
    const estado = (params.get('estado') || 'normal').toLowerCase();

    if (estado === 'sin-permisos') {
      $('staffWorkspace').hidden = true;
      $('headingActions').hidden = true;
      $('blockingTitle').textContent = 'Solo disponible para Administración';
      $('blockingDesc').textContent =
        'Tu cuenta no tiene rol Administrador vigente para ver o modificar el personal del colegio (HTTP 403).';
      $('blockingPrimaryBtn').hidden = true;
      $('blockingState').hidden = false;
      return;
    }

    if (estado === 'error') {
      $('staffWorkspace').hidden = true;
      $('blockingTitle').textContent = 'No pudimos cargar el personal';
      $('blockingDesc').textContent =
        'Hubo un problema de conexión con el servidor. No mostramos una lista vacía para evitar confusión.';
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
      state.accounts = [];
      state.invitations = [];
      state.selectedAccountId = null;
      updateMetrics();
      renderAccountsList();
      return;
    }

    if (estado === 'cuenta-suspendida') {
      state.selectedAccountId = 'acc-susp-01';
      setBanner(
        'warning',
        'Cuenta suspendida',
        'Al suspender una cuenta, el servidor cierra sus sesiones activas de inmediato y bloquea el acceso a puerta y aula.'
      );
    } else if (estado === 'sin-mfa') {
      state.sessionMfaVerified = false;
      renderMfaChip();
      setBanner(
        'warning',
        'Código MFA requerido para cambiar roles',
        'Completa la verificación en dos pasos de tu sesión de Administrador antes de modificar permisos.'
      );
    } else if (estado === 'conflicto-version') {
      state.simulateVersionConflict = true;
      setBanner(
        'warning',
        'Edición concurrente detectada (HTTP 409)',
        'Otro administrador actualizó esta cuenta hace un momento. Al guardar se verifica la versión vigente.'
      );
    }

    updateMetrics();
    renderMfaChip();
    renderAccountsList();

    if (estado === 'invitar') {
      openInviteDialog();
    } else if (estado === 'editar' || estado === 'sin-mfa' || estado === 'conflicto-version') {
      openEditAccountDialog('acc-doc-01');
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

    $('staffSearchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderAccountsList();
    });

    $('staffStatusFilter').addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      renderAccountsList();
    });

    document.querySelectorAll('[data-role-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.roleFilter = btn.dataset.roleFilter;
        document.querySelectorAll('[data-role-filter]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        renderAccountsList();
      });
    });

    $('accountsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-account]');
      if (!btn) return;
      state.selectedAccountId = btn.dataset.selectAccount;
      renderAccountsList();
    });

    $('invitationsList').addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy-invite]');
      if (copyBtn) {
        const inv = state.invitations.find((i) => i.id === copyBtn.dataset.copyInvite);
        if (inv) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(inv.linkPreview).catch(() => {});
          }
          showToast(`Enlace de invitación de ${inv.displayName} copiado.`);
        }
        return;
      }

      const cancelBtn = e.target.closest('[data-cancel-invite]');
      if (cancelBtn) {
        const idx = state.invitations.findIndex((i) => i.id === cancelBtn.dataset.cancelInvite);
        if (idx >= 0) {
          const removed = state.invitations.splice(idx, 1)[0];
          updateMetrics();
          renderAccountsList();
          showToast(`Invitación para ${removed.email} anulada.`);
        }
      }
    });

    $('openInviteBtn').addEventListener('click', openInviteDialog);
    $('editAccountBtn').addEventListener('click', () => openEditAccountDialog());
    $('quickSuspendBtn').addEventListener('click', () => {
      const acc = getAccountById(state.selectedAccountId);
      if (!acc) return;
      openEditAccountDialog(acc.id, !acc.active);
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = $(btn.dataset.closeDialog);
        if (dlg && dlg.open) dlg.close();
      });
    });

    $('inviteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = $('inviteEmail').value.trim().toLowerCase();
      const given = $('inviteGiven').value.trim();
      const family = $('inviteFamily').value.trim();
      const roles = Array.from(document.querySelectorAll('input[name="inviteRole"]:checked')).map(
        (c) => c.value
      );
      const alertEl = $('inviteFormAlert');

      if (!email || !email.includes('@')) {
        $('inviteFormAlertText').textContent = 'Ingresa un correo electrónico válido.';
        alertEl.hidden = false;
        return;
      }
      if (!given || !family) {
        $('inviteFormAlertText').textContent = 'Completa los nombres y apellidos.';
        alertEl.hidden = false;
        return;
      }
      if (roles.length === 0) {
        $('inviteFormAlertText').textContent = 'Selecciona al menos un rol para esta cuenta.';
        alertEl.hidden = false;
        return;
      }
      alertEl.hidden = true;

      const link = `https://colegio.local/access?mode=invite#token=inv-${Math.random().toString(36).slice(2, 10)}-72h`;
      state.invitations.unshift({
        id: `inv-${Date.now()}`,
        email,
        displayName: `${given} ${family}`,
        roles,
        hoursRemaining: 72,
        createdAt: `${SCHOOL_TODAY} 11:15`,
        linkPreview: link,
      });

      $('inviteGeneratedLink').textContent = link;
      $('inviteSuccessBox').hidden = false;
      $('submitInviteBtn').disabled = true;
      updateMetrics();
      renderAccountsList();
      showToast(`Invitación emitida para ${given} ${family} (vigencia 72 h).`);
    });

    $('copyInviteLinkBtn').addEventListener('click', () => {
      const link = $('inviteGeneratedLink').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      showToast('Enlace de activación copiado.');
    });

    $('editAccountActive').addEventListener('change', (e) => {
      $('suspendHint').hidden = e.target.value === 'true';
    });

    $('editAccountReason').addEventListener('input', (e) => {
      const len = e.target.value.trim().length;
      $('editReasonCounter').textContent = `${len} / 10 caracteres mínimos`;
    });

    $('editAccountForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = getAccountById($('editAccountForm').dataset.accountId);
      if (!acc) return;
      const alertEl = $('editAccountAlert');
      const alertText = $('editAccountAlertText');

      if (!state.sessionMfaVerified) {
        alertText.innerHTML =
          '<strong>Verificación MFA requerida (403)</strong><p>Verifica tu código MFA antes de modificar roles.</p>';
        alertEl.hidden = false;
        return;
      }

      const roles = Array.from(document.querySelectorAll('input[name="editRole"]:checked')).map(
        (c) => c.value
      );
      if (acc.roles.includes('GUARDIAN') && !roles.includes('GUARDIAN')) {
        roles.push('GUARDIAN');
      }
      const active = $('editAccountActive').value === 'true';
      const reason = $('editAccountReason').value.trim();

      if (roles.length === 0) {
        alertText.innerHTML =
          '<strong>Rol requerido</strong><p>La cuenta debe tener al menos un rol asignado.</p>';
        alertEl.hidden = false;
        return;
      }
      if (reason.length < 10) {
        alertText.innerHTML =
          '<strong>Motivo insuficiente</strong><p>Escribe un motivo de al menos 10 caracteres para el registro de auditoría.</p>';
        alertEl.hidden = false;
        return;
      }

      if (state.simulateVersionConflict) {
        state.simulateVersionConflict = false;
        acc.version += 1;
        alertText.innerHTML =
          `<strong>Conflicto de versión (409)</strong><p>La cuenta ya está en v${acc.version}. Revisa el cambio y vuelve a confirmar.</p>`;
        alertEl.hidden = false;
        $('editVersionLabel').textContent = `Versión actualizada: v${acc.version}`;
        renderInspector();
        return;
      }

      acc.roles = roles;
      acc.active = active;
      acc.version += 1;
      $('editAccountDialog').close();
      updateMetrics();
      renderAccountsList();
      showToast(
        active
          ? `${acc.displayName} actualizado (v${acc.version}).`
          : `${acc.displayName} suspendido y sesiones cerradas.`
      );
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    applyUrlState();
  });
})();
