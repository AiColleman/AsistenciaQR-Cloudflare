const el = (id) => document.getElementById(id);
const sidebar = el('sidebar');
const menuButton = el('menuButton');
const sidebarBackdrop = el('sidebarBackdrop');
const settingsToggle = el('settingsToggle');
const settingsChildren = el('settingsChildren');
const narrowScreen = window.matchMedia('(max-width: 820px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const banner = el('stateBanner');
const bannerTitle = el('stateBannerTitle');
const bannerDesc = el('stateBannerDesc');
const bannerAction = el('stateBannerAction');

const openBatchBtn = el('openBatchBtn');
const batchDialog = el('batchDialog');
const batchReasonField = el('batchReasonField');
const batchReason = el('batchReason');
const batchReasonError = el('batchReasonError');

const actionDialog = el('actionDialog');
const actionReason = el('actionReason');
const actionReasonError = el('actionReasonError');

const inspectDialog = el('inspectDialog');
const inspectCardBtn = el('inspectCardBtn');

const primaryActionBtn = el('primaryActionBtn');
const primaryActionLabel = el('primaryActionLabel');
const reissueBtn = el('reissueBtn');
const revokeBtn = el('revokeBtn');

const escapeHtml = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function setMenu(open, restoreFocus = false) {
  document.body.classList.toggle('nav-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
  sidebarBackdrop.hidden = !open;
  sidebar.inert = narrowScreen.matches && !open;
  if (open) settingsToggle.focus();
  if (restoreFocus) menuButton.focus();
}

settingsToggle.addEventListener('click', () => {
  const open = settingsToggle.getAttribute('aria-expanded') !== 'true';
  settingsToggle.setAttribute('aria-expanded', String(open));
  settingsChildren.hidden = !open;
});

setMenu(false);
narrowScreen.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
sidebarBackdrop.addEventListener('click', () => setMenu(false, true));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false, true);
});

/* =========================================================
   RENDERIZADO DEL CARNET PVC OFICIAL CR-80 + INTERACCIÓN 3D
   ========================================================= */
function buildCrestSvg() {
  return `<svg class="pvc-crest" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="36" fill="#fef3c7" stroke="#e5a95c" stroke-width="3.5"/>
    <path d="M40 7 A33 33 0 0 0 40 73 Z" fill="#132245"/>
    <path d="M40 7 A33 33 0 0 1 40 73 Z" fill="#881337"/>
    <rect x="9" y="31" width="62" height="18" rx="3" fill="#fffaf4"/>
    <text x="40" y="43.5" text-anchor="middle" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#132245">MPB</text>
  </svg>`;
}

function buildGuillocheSvg() {
  return `<svg class="pvc-guilloche" viewBox="0 0 640 404" preserveAspectRatio="none" aria-hidden="true">
    <g fill="none" stroke="rgba(122,36,58,0.065)" stroke-width="1.2">
      <path d="M0 240 Q160 175 320 240 T640 240"/>
      <path d="M0 258 Q160 193 320 258 T640 258"/>
      <path d="M0 276 Q160 211 320 276 T640 276"/>
      <path d="M0 294 Q160 229 320 294 T640 294"/>
      <path d="M0 312 Q160 247 320 312 T640 312"/>
      <path d="M0 330 Q160 265 320 330 T640 330"/>
      <path d="M0 348 Q160 283 320 348 T640 348"/>
    </g>
  </svg>`;
}

function buildQrSvg(isRevoked) {
  const fill = isRevoked ? '#9b7b80' : '#1b1524';
  const cornerStroke = isRevoked ? '#dc2626' : '#10b981';
  const cells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if ((r * 5 + c * 3 + r) % 2 === 0) {
        cells.push(`<rect x="${34 + c * 5.2}" y="${34 + r * 5.2}" width="3.8" height="3.8" rx="0.6" fill="${fill}"/>`);
      }
    }
  }
  return `
    <svg class="pvc-qr-corners" viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="${cornerStroke}" stroke-width="3.2" stroke-linecap="round">
        <path d="M4 18 V4 H18"/>
        <path d="M82 4 H96 V18"/>
        <path d="M4 82 V96 H18"/>
        <path d="M82 96 H96 V82"/>
      </g>
    </svg>
    <svg class="pvc-qr-svg" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="2.5" fill="none" stroke="${fill}" stroke-width="4.5"/>
      <rect x="13" y="13" width="10" height="10" rx="1" fill="${fill}"/>
      <rect x="70" y="6" width="24" height="24" rx="2.5" fill="none" stroke="${fill}" stroke-width="4.5"/>
      <rect x="77" y="13" width="10" height="10" rx="1" fill="${fill}"/>
      <rect x="6" y="70" width="24" height="24" rx="2.5" fill="none" stroke="${fill}" stroke-width="4.5"/>
      <rect x="13" y="77" width="10" height="10" rx="1" fill="${fill}"/>
      ${cells.join('')}
      <rect x="74" y="74" width="16" height="16" rx="2" fill="none" stroke="${fill}" stroke-width="3"/>
      <rect x="79" y="79" width="6" height="6" fill="${fill}"/>
    </svg>`;
}

function buildPhotoSilhouette(hasPhoto) {
  if (!hasPhoto) {
    return `<svg class="pvc-photo-silhouette" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 16a4 4 0 0 1 4-4h4l3-4h10l3 4h4a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z"/>
      <circle cx="24" cy="25" r="6"/>
    </svg>
    <span class="pvc-photo-caption">Sin fotografía</span>`;
  }
  return `<svg class="pvc-photo-silhouette" viewBox="0 0 80 96" aria-hidden="true">
    <circle cx="40" cy="30" r="15" fill="#9a5c6c" opacity=".45"/>
    <path d="M14 88c2-20 14-31 26-31s24 11 26 31" fill="#7a243a" opacity=".55"/>
    <path d="M31 59l9 12 9-12" fill="#fff"/>
  </svg>
  <span class="pvc-photo-caption">Foto verificada</span>`;
}

function renderPvcCardHtml(cfg) {
  const stateCls =
    cfg.status === 'ACTIVE'
      ? 'is-active'
      : cfg.status === 'PENDING'
        ? 'is-pending'
        : cfg.status === 'REVOKED'
          ? 'is-revoked'
          : 'is-none';
  const chipLabel =
    cfg.status === 'ACTIVE'
      ? '● ACTIVA'
      : cfg.status === 'PENDING'
        ? '◌ PENDIENTE'
        : cfg.status === 'REVOKED'
          ? '✕ REVOCADA'
          : '○ SIN EMITIR';
  const qrCaption =
    cfg.status === 'ACTIVE'
      ? `● QR ACTIVO ${cfg.version || ''}`.trim()
      : cfg.status === 'PENDING'
        ? '◌ GENERANDO PDF'
        : cfg.status === 'REVOKED'
          ? '✕ QR BLOQUEADO'
          : 'QR PENDIENTE';

  return `<article class="pvc-card ${stateCls}" aria-label="Carnet estudiantil oficial PVC">
    ${buildGuillocheSvg()}
    <div class="pvc-glare"></div>
    <div class="pvc-revoked-stamp" aria-hidden="true"><span>REVOCADO</span></div>

    <header class="pvc-header">
      ${buildCrestSvg()}
      <div class="pvc-brand">
        <span class="pvc-kicker">Institución Educativa Pública · Ayacucho</span>
        <strong class="pvc-school">I.E.P. María Parado de Bellido</strong>
        <span class="pvc-doc-type">CARNET ESTUDIANTIL OFICIAL · ${escapeHtml(cfg.year || 'AÑO VIGENTE')}</span>
      </div>
      <span class="pvc-shift-pill">${escapeHtml(cfg.shiftBadge || 'TURNO')}</span>
    </header>

    <div class="pvc-body">
      <div class="pvc-photo-col">
        <div class="pvc-photo-frame ${cfg.hasPhoto ? 'has-photo' : 'is-missing'}">
          ${buildPhotoSilhouette(cfg.hasPhoto)}
        </div>
        <span class="pvc-status-chip ${stateCls}">${escapeHtml(chipLabel)}</span>
      </div>

      <div class="pvc-identity-col">
        <div>
          <span class="pvc-field-label">Estudiante</span>
          <h3 class="pvc-student-name">${escapeHtml(cfg.label)}</h3>
        </div>
        <span class="pvc-group-line">${escapeHtml(cfg.group)}</span>
        <div class="pvc-divider"></div>
        <div class="pvc-meta-grid">
          <div>
            <span class="pvc-field-label">Código</span>
            <span class="pvc-meta-val">${escapeHtml(cfg.code)}</span>
          </div>
          <div>
            <span class="pvc-field-label">Versión</span>
            <span class="pvc-meta-val">${escapeHtml(cfg.version || '—')}</span>
          </div>
        </div>
        <div class="pvc-dual-box">
          <div class="pvc-dual-item"><span class="pvc-dual-dot">✓</span><span>Control de ingreso en puerta</span></div>
          <div class="pvc-dual-item"><span class="pvc-dual-dot">✓</span><span>Asistencia diaria en aula</span></div>
        </div>
      </div>

      <div class="pvc-qr-col">
        <div class="pvc-qr-box">
          ${buildQrSvg(cfg.status === 'REVOKED')}
          <div class="pvc-laser" aria-hidden="true"></div>
          <div class="pvc-pending-sweep" aria-hidden="true"></div>
        </div>
        <span class="pvc-qr-caption">${escapeHtml(qrCaption)}</span>
      </div>
    </div>

    <footer class="pvc-footer">
      I.E.P. MARÍA PARADO DE BELLIDO · CREDENCIAL INSTITUCIONAL ${escapeHtml(cfg.version ? `· ${cfg.version.toUpperCase()}` : '')}
    </footer>
  </article>`;
}

function attachPvc3DInteraction(host) {
  if (!host || reducedMotion.matches) return;
  let targetRx = 0;
  let targetRy = 0;
  let curRx = 0;
  let curRy = 0;
  let rafId = null;

  function step() {
    const card = host.querySelector('.pvc-card');
    if (!card) {
      rafId = null;
      return;
    }
    curRx += (targetRx - curRx) * 0.14;
    curRy += (targetRy - curRy) * 0.14;
    card.style.setProperty('--rx', `${curRx.toFixed(2)}deg`);
    card.style.setProperty('--ry', `${curRy.toFixed(2)}deg`);
    card.style.setProperty('--shadow-x', `${(-curRy * 1.4).toFixed(1)}px`);
    card.style.setProperty('--shadow-y', `${(18 + curRx * 1.2).toFixed(1)}px`);

    if (Math.abs(targetRx - curRx) > 0.03 || Math.abs(targetRy - curRy) > 0.03) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = null;
    }
  }

  host.addEventListener('pointermove', (event) => {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    targetRy = (x - 0.5) * 20;
    targetRx = (0.5 - y) * 16;

    const card = host.querySelector('.pvc-card');
    if (card) {
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-opacity', '1');
    }
    if (!rafId) rafId = requestAnimationFrame(step);
  });

  host.addEventListener('pointerleave', () => {
    targetRx = 0;
    targetRy = 0;
    const card = host.querySelector('.pvc-card');
    if (card) card.style.setProperty('--glare-opacity', '0');
    if (!rafId) rafId = requestAnimationFrame(step);
  });
}

let currentCardConfig = {
  year: '2026',
  shiftBadge: 'PRIMARIA · MAÑANA',
  label: 'Selecciona un registro',
  code: 'EST-XXXX-XXXX',
  group: 'Grado · Sección · Turno',
  hasPhoto: true,
  status: 'NONE',
  statusText: 'Sin seleccionar',
  version: '',
  issuedAt: '—',
  pdfText: '—',
  revocationReason: '',
  primaryLabel: 'Descargar PDF',
  primaryEnabled: false,
  canReissue: false,
  canRevoke: false,
};

function showBanner(title, desc, options = {}) {
  bannerTitle.textContent = title;
  bannerDesc.textContent = desc;
  banner.classList.toggle('is-neutral', Boolean(options.neutral));
  banner.classList.toggle('is-warning', Boolean(options.warning));
  if (options.actionLabel) {
    bannerAction.textContent = options.actionLabel;
    bannerAction.hidden = false;
  } else {
    bannerAction.hidden = true;
  }
  banner.hidden = false;
}

function showStudioNotice(title, desc, isError = false) {
  el('studioNoticeTitle').textContent = title;
  el('studioNoticeDesc').textContent = desc;
  el('studioNotice').classList.toggle('is-error', isError);
  el('studioNotice').hidden = false;
}

function applyStudioPreview(cfg) {
  currentCardConfig = { ...currentCardConfig, ...cfg };
  el('pvcCardHost').innerHTML = renderPvcCardHtml(currentCardConfig);
  el('inspectCardHost').innerHTML = renderPvcCardHtml(currentCardConfig);

  el('detailStatus').textContent = currentCardConfig.statusText;
  el('detailVersion').textContent = currentCardConfig.version || '—';
  el('detailIssuedAt').textContent = currentCardConfig.issuedAt || '—';
  el('detailPdf').textContent = currentCardConfig.pdfText || '—';

  if (currentCardConfig.revocationReason) {
    el('detailRevocation').textContent = currentCardConfig.revocationReason;
    el('detailRevocationRow').hidden = false;
  } else {
    el('detailRevocationRow').hidden = true;
  }

  primaryActionLabel.textContent = currentCardConfig.primaryLabel || 'Descargar PDF';
  primaryActionBtn.disabled = !currentCardConfig.primaryEnabled;
  reissueBtn.disabled = !currentCardConfig.canReissue;
  revokeBtn.disabled = !currentCardConfig.canRevoke;
}

attachPvc3DInteraction(el('pvcCardHost'));
attachPvc3DInteraction(el('inspectCardHost'));

function openInspectModal() {
  el('inspectCardHost').innerHTML = renderPvcCardHtml(currentCardConfig);
  inspectDialog.showModal();
}

inspectCardBtn.addEventListener('click', openInspectModal);
el('pvcCardHost').addEventListener('click', openInspectModal);
el('closeInspectBtn').addEventListener('click', () => inspectDialog.close());
el('closeInspectBtn2').addEventListener('click', () => inspectDialog.close());

// Modales operativos
openBatchBtn.addEventListener('click', () => {
  batchReasonError.hidden = true;
  batchDialog.showModal();
});

document.querySelectorAll('input[name="batchMode"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    const isReissue = document.querySelector('input[name="batchMode"]:checked')?.value === 'reissue';
    batchReasonField.hidden = !isReissue;
  });
});

el('batchForm').addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'confirm') return;
  const isReissue = document.querySelector('input[name="batchMode"]:checked')?.value === 'reissue';
  if (isReissue && batchReason.value.trim().length < 10) {
    event.preventDefault();
    batchReasonError.textContent = 'Ingresa un motivo de al menos 10 caracteres para reemitir la sección.';
    batchReasonError.hidden = false;
  }
});

function openActionModal(mode) {
  actionReasonError.hidden = true;
  actionReason.value = '';
  const isRevoke = mode === 'revoke';
  el('actionDialogTitle').textContent = isRevoke ? 'Revocar credencial vigente' : 'Reponer carnet QR';
  el('actionDialogDesc').textContent = isRevoke
    ? 'El código QR actual dejará de aceptarse de inmediato en puerta y aula hasta que se emita una nueva credencial.'
    : 'Se revocará el código QR actual y se emitirá una nueva versión con archivo PDF listo para reimpresión.';
  el('actionStudent').textContent = currentCardConfig.code;
  el('actionBefore').textContent = currentCardConfig.statusText;
  el('actionAfter').textContent = isRevoke ? 'Revocada (sin QR activo)' : 'Nueva versión activa y PDF regenerado';
  el('confirmActionBtn').textContent = isRevoke ? 'Revocar credencial' : 'Reponer carnet';
  actionDialog.showModal();
}

reissueBtn.addEventListener('click', () => openActionModal('reissue'));
revokeBtn.addEventListener('click', () => openActionModal('revoke'));

el('actionForm').addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'confirm') return;
  if (actionReason.value.trim().length < 10) {
    event.preventDefault();
    actionReasonError.textContent = 'El motivo auditable debe tener al menos 10 caracteres.';
    actionReasonError.hidden = false;
  }
});

el('credFilters').addEventListener('submit', (event) => {
  event.preventDefault();
  showBanner(
    'Aún sin conexión al servicio del colegio',
    'La consulta del padrón y la generación de archivos PDF se habilitarán al conectar el servicio institucional.',
    { neutral: true }
  );
});

// Render inicial limpio
applyStudioPreview(currentCardConfig);

// Estados específicos obligatorios por parámetro URL (sin controles de demo visibles en pantalla)
const state = new URLSearchParams(window.location.search).get('estado');
if (state === 'activa') {
  applyStudioPreview({
    year: '2026',
    shiftBadge: 'PRIMARIA · MAÑANA',
    label: 'Registro sintético de padrón',
    code: 'EST-2026-0001',
    group: '1.° Grado · Sección A',
    hasPhoto: true,
    status: 'ACTIVE',
    statusText: 'Activa',
    version: 'v1',
    issuedAt: 'Confirmada por servidor',
    pdfText: 'PDF listo (verificado)',
    primaryLabel: 'Descargar PDF',
    primaryEnabled: true,
    canReissue: true,
    canRevoke: true,
  });
} else if (state === 'pending') {
  showBanner(
    'Generación de credencial en curso',
    'La credencial está en estado PENDING mientras el servidor completa y verifica el archivo PDF. La descarga se habilitará automáticamente al finalizar.',
    { neutral: true }
  );
  applyStudioPreview({
    year: '2026',
    shiftBadge: 'PRIMARIA · MAÑANA',
    label: 'Registro sintético de padrón',
    code: 'EST-2026-0002',
    group: '1.° Grado · Sección A',
    hasPhoto: true,
    status: 'PENDING',
    statusText: 'Pendiente (PENDING)',
    version: 'v1',
    issuedAt: 'Esperando artefacto',
    pdfText: 'Generando PDF en servidor…',
    primaryLabel: 'Generando PDF…',
    primaryEnabled: false,
    canReissue: false,
    canRevoke: false,
  });
} else if (state === 'pdf-fallido') {
  showBanner(
    'No se pudo generar el archivo PDF',
    'El servidor detuvo la emisión porque falló la creación del artefacto PDF. No se activó una credencial incompleta; puedes reintentar sin duplicar registros.',
    { actionLabel: 'Reintentar emisión' }
  );
  showStudioNotice(
    'Artefacto PDF fallido',
    'La generación del documento no concluyó. Vuelve a intentar para emitir un carnet descargable y verificable.',
    true
  );
  applyStudioPreview({
    year: '2026',
    shiftBadge: 'SECUNDARIA · TARDE',
    label: 'Registro sintético de padrón',
    code: 'EST-2026-0003',
    group: '2.° Grado · Sección B',
    hasPhoto: true,
    status: 'PENDING',
    statusText: 'PDF fallido',
    version: 'v1',
    issuedAt: 'No confirmada',
    pdfText: 'Error al generar PDF',
    primaryLabel: 'Reintentar generación PDF',
    primaryEnabled: true,
    canReissue: false,
    canRevoke: false,
  });
} else if (state === 'revocada') {
  applyStudioPreview({
    year: '2026',
    shiftBadge: 'PRIMARIA · MAÑANA',
    label: 'Registro sintético de padrón',
    code: 'EST-2026-0004',
    group: '4.° Grado · Sección A',
    hasPhoto: true,
    status: 'REVOKED',
    statusText: 'Revocada',
    version: 'v1',
    issuedAt: 'Revocada en servidor',
    pdfText: 'No vigente para impresión',
    revocationReason: 'Pérdida del carnet físico reportada a secretaría.',
    primaryLabel: 'Emitir nueva credencial',
    primaryEnabled: true,
    canReissue: false,
    canRevoke: false,
  });
} else if (state === 'sin-foto') {
  showStudioNotice(
    'Estudiante sin fotografía privada',
    'Puedes emitir la credencial QR, pero se recomienda cargar primero la fotografía privada en su ficha de Estudiantes para facilitar la verificación visual en puerta.'
  );
  applyStudioPreview({
    year: '2026',
    shiftBadge: 'SECUNDARIA · TARDE',
    label: 'Registro sintético de padrón',
    code: 'EST-2026-0005',
    group: '1.° Grado · Sección A',
    hasPhoto: false,
    status: 'NONE',
    statusText: 'Sin emitir',
    version: '',
    issuedAt: '—',
    pdfText: 'Sin archivo generado',
    primaryLabel: 'Emitir carnet',
    primaryEnabled: true,
    canReissue: false,
    canRevoke: false,
  });
} else if (state === 'lote-parcial') {
  showBanner(
    'Lote finalizado con observaciones',
    'Se generó el PDF para los estudiantes habilitados de la sección, pero quedaron registros omitidos por encontrarse desactivados o en proceso pendiente.',
    { warning: true, actionLabel: 'Ver detalle del lote' }
  );
  el('batchLedger').open = true;
  el('batchCountBadge').textContent = '1 lote';
  el('batchLedgerBody').innerHTML = `<div class="batch-item">
    <div>
      <strong>Lote por sección · Estado parcial</strong>
      <span>PDF generado con observaciones · Revisar registros omitidos antes de imprimir</span>
    </div>
    <button class="button button-secondary" type="button">Descargar PDF</button>
  </div>`;
} else if (state === 'conflicto') {
  showBanner(
    'La credencial cambió en otro equipo',
    'Otro administrador modificó o revocó esta credencial recientemente. Actualiza la vista antes de emitir o revocar.',
    { actionLabel: 'Actualizar vista' }
  );
} else if (state === 'sin-conexion') {
  showBanner(
    'Sin conexión',
    'Restablece la conexión a internet para consultar credenciales o generar archivos PDF.',
    { actionLabel: 'Reintentar' }
  );
} else if (state === 'servidor') {
  showBanner(
    'Servicio de credenciales no disponible',
    'No se pudo completar la solicitud en este momento. Ningún carnet fue revocado ni emitido parcialmente.',
    { actionLabel: 'Volver a intentar' }
  );
} else if (state === 'sesion-vencida') {
  openBatchBtn.disabled = true;
  showBanner(
    'Sesión vencida',
    'Tu sesión expiró. Inicia sesión nuevamente para gestionar carnets y credenciales.',
    { actionLabel: 'Iniciar sesión' }
  );
} else if (state === 'sin-permiso') {
  openBatchBtn.disabled = true;
  showBanner(
    'Acceso restringido',
    'La emisión, reposición y revocación de credenciales QR está reservada al perfil de administración vigente.'
  );
}
