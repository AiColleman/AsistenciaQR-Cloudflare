const el = (id) => document.getElementById(id);
const sidebar = el('sidebar');
const menuButton = el('menuButton');
const sidebarBackdrop = el('sidebarBackdrop');
const settingsToggle = el('settingsToggle');
const settingsChildren = el('settingsChildren');
const narrowScreen = window.matchMedia('(max-width: 820px)');

const opticalChamber = el('opticalChamber');
const cameraFeed = el('cameraFeed');
const toggleContextBtn = el('toggleContextBtn');
const toggleContextLabel = el('toggleContextLabel');
const openManualBtn = el('openManualBtn');
const openExceptionBtn = el('openExceptionBtn');
const manualDialog = el('manualDialog');
const exceptionDialog = el('exceptionDialog');

let activeStream = null;
let stationOpen = false;
let ttlInterval = null;
let remainingSeconds = 28;

const escapeHtml = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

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

function stopCamera() {
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
  cameraFeed.srcObject = null;
  cameraFeed.hidden = true;
}

function showBanner(title, desc, options = {}) {
  const banner = el('gateBanner');
  el('gateBannerTitle').textContent = title;
  el('gateBannerDesc').textContent = desc;
  banner.className = `gate-banner${options.tone ? ` is-${options.tone}` : ''}`;
  const actionBtn = el('gateBannerAction');
  if (options.actionLabel) {
    actionBtn.textContent = options.actionLabel;
    actionBtn.hidden = false;
  } else {
    actionBtn.hidden = true;
  }
  banner.hidden = false;
}

function setMode(mode) {
  const isScanner = mode === 'scanner';
  el('tabScannerBtn').classList.toggle('is-active', isScanner);
  el('tabScannerBtn').setAttribute('aria-selected', String(isScanner));
  el('tabLogBtn').classList.toggle('is-active', !isScanner);
  el('tabLogBtn').setAttribute('aria-selected', String(!isScanner));
  el('panelScanner').hidden = !isScanner;
  el('panelLog').hidden = isScanner;
}

el('tabScannerBtn').addEventListener('click', () => setMode('scanner'));
el('tabLogBtn').addEventListener('click', () => setMode('log'));

function showDeskState(which) {
  el('deskIdle').hidden = which !== 'idle';
  el('deskPreview').hidden = which !== 'preview';
  el('deskConfirmed').hidden = which !== 'confirmed';
}

function setDayPill(label, cls) {
  const pill = el('dayStatePill');
  pill.textContent = label;
  pill.className = `day-state-pill ${cls || ''}`.trim();
}

function startTtlCountdown(initialSec = 28) {
  if (ttlInterval) clearInterval(ttlInterval);
  remainingSeconds = initialSec;
  const renderTick = () => {
    const secStr = String(Math.max(0, remainingSeconds)).padStart(2, '0');
    el('ttlText').textContent = `00:${secStr} para confirmar`;
    el('ttlBar').style.width = `${Math.max(0, (remainingSeconds / 30) * 100).toFixed(1)}%`;
  };
  renderTick();
  ttlInterval = window.setInterval(() => {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      clearInterval(ttlInterval);
      ttlInterval = null;
      applyPreviewExpiredState();
      return;
    }
    renderTick();
  }, 1000);
}

function applyScanningReadyState() {
  stationOpen = true;
  if (ttlInterval) clearInterval(ttlInterval);
  setDayPill('Jornada abierta', 'is-open');
  opticalChamber.dataset.scannerState = 'scanning';
  el('chamberStatusLabel').textContent = 'Lector óptico activo · esperando carnet QR';
  toggleContextLabel.textContent = 'Cerrar puesto';
  showDeskState('idle');
}

function applyFrozenPreview(cfg) {
  stationOpen = true;
  setDayPill('Jornada abierta', 'is-open');
  opticalChamber.dataset.scannerState = 'locked';
  el('chamberStatusLabel').textContent = 'Lector en pausa · verificando identidad';
  el('overlayTitle').textContent = 'Lector bloqueado durante la verificación';
  el('overlayDesc').textContent = 'Confirma o cancela la ficha actual a la derecha antes de presentar el siguiente carnet.';
  toggleContextLabel.textContent = 'Cerrar puesto';

  const photoBox = el('previewPhotoBox');
  photoBox.classList.toggle('is-missing', !cfg.hasPhoto);
  el('previewPhotoSeal').textContent = cfg.hasPhoto ? 'Foto privada verificada' : 'Sin fotografía cargada';

  const badge = el('previewPunctualityBadge');
  badge.textContent = cfg.late ? 'Tardanza' : 'Puntual';
  badge.className = `punctuality-badge ${cfg.late ? 'is-late' : 'is-ontime'}`;

  el('previewObservedTime').textContent = `Hora servidor: ${cfg.observedTime}`;
  el('previewStudentName').textContent = cfg.studentLabel;
  el('previewStudentCode').textContent = cfg.studentCode;
  el('previewStudentSection').textContent = cfg.sectionLabel;

  const alertBox = el('previewAlert');
  if (cfg.alertTitle) {
    el('previewAlertTitle').textContent = cfg.alertTitle;
    el('previewAlertDesc').textContent = cfg.alertDesc;
    alertBox.hidden = false;
    el('doubtIdentityBtn').hidden = !cfg.doubtful;
  } else {
    alertBox.hidden = true;
    el('doubtIdentityBtn').hidden = true;
  }

  showDeskState('preview');
  startTtlCountdown(cfg.ttl ?? 28);
}

function applyConfirmedState(cfg) {
  if (ttlInterval) clearInterval(ttlInterval);
  stationOpen = true;
  setDayPill('Jornada abierta', 'is-open');
  opticalChamber.dataset.scannerState = 'scanning';
  el('chamberStatusLabel').textContent = 'Ingreso confirmado · visor listo';
  toggleContextLabel.textContent = 'Cerrar puesto';

  el('confirmedMeta').textContent = `Hora confirmada por servidor: ${cfg.confirmedTime}`;
  el('confirmedStudent').textContent = `${cfg.studentLabel} (${cfg.studentCode})`;
  el('confirmedSection').textContent = cfg.sectionLabel;
  el('confirmedPunctuality').textContent = cfg.punctuality;

  el('recentCountBadge').textContent = '1 hoy';
  el('recentList').innerHTML = `<li class="recent-item">
    <div><strong>${escapeHtml(cfg.studentCode)}</strong> · ${escapeHtml(cfg.sectionShort)}</div>
    <span>${escapeHtml(cfg.punctuality)} · ${escapeHtml(cfg.confirmedTime)}</span>
  </li>`;

  showDeskState('confirmed');
}

function applyPreviewExpiredState() {
  if (ttlInterval) clearInterval(ttlInterval);
  opticalChamber.dataset.scannerState = 'error';
  el('chamberStatusLabel').textContent = 'Vista previa vencida (30 s)';
  el('overlayTitle').textContent = 'La vista previa de 30 s expiró';
  el('overlayDesc').textContent = 'No se guardó ningún ingreso. Vuelve a presentar el carnet QR para generar una nueva verificación.';
  showBanner(
    'La ficha congelada venció sin confirmarse',
    'Por seguridad, toda vista previa caduca a los 30 segundos. Presenta nuevamente el carnet del estudiante.',
    { tone: 'warning', actionLabel: 'Reanudar lector' }
  );
  showDeskState('idle');
}

toggleContextBtn.addEventListener('click', async () => {
  if (stationOpen) {
    stopCamera();
    stationOpen = false;
    if (ttlInterval) clearInterval(ttlInterval);
    opticalChamber.dataset.scannerState = 'standby';
    el('chamberStatusLabel').textContent = 'Puesto en espera de apertura';
    el('overlayTitle').textContent = 'Puesto cerrado';
    el('overlayDesc').textContent = 'Abre nuevamente el puesto autorizado para habilitar la lectura de carnets QR.';
    toggleContextLabel.textContent = 'Abrir puesto y cámara';
    setDayPill('Jornada por abrir', '');
    showDeskState('idle');
    return;
  }

  applyScanningReadyState();
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      const facing = el('cameraDeviceSelect').value || 'environment';
      activeStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
      cameraFeed.srcObject = activeStream;
      cameraFeed.hidden = false;
      await cameraFeed.play().catch(() => {});
    } catch {
      // Si el equipo no otorga cámara en la maqueta, mantiene el visor óptico listo sin romper el flujo
    }
  }
});

el('cancelPreviewBtn').addEventListener('click', () => {
  el('gateBanner').hidden = true;
  applyScanningReadyState();
});

el('confirmArrivalBtn').addEventListener('click', () => {
  const code = el('previewStudentCode').textContent || 'EST-2026-0001';
  const name = el('previewStudentName').textContent || 'Registro sintético de padrón';
  const section = el('previewStudentSection').textContent || 'Primaria · 1.° Grado · Sección A · Mañana';
  const punctuality = el('previewPunctualityBadge').textContent || 'Puntual';
  applyConfirmedState({
    confirmedTime: '07:24:21',
    studentLabel: name,
    studentCode: code,
    sectionLabel: section,
    sectionShort: '1.° A · Mañana',
    punctuality,
  });
});

el('nextStudentBtn').addEventListener('click', () => {
  applyScanningReadyState();
});

el('gateBannerAction').addEventListener('click', () => {
  el('gateBanner').hidden = true;
  applyScanningReadyState();
});

// Modales operativos
openManualBtn.addEventListener('click', () => {
  el('manualQueryError').hidden = true;
  manualDialog.returnValue = '';
  manualDialog.showModal();
});

el('manualForm').addEventListener('submit', (event) => {
  if (event.submitter && event.submitter.value !== 'confirm') return;
  const q = el('manualQuery').value.trim();
  if (q.length < 3) {
    event.preventDefault();
    el('manualQueryError').textContent = 'Ingresa el código institucional o al menos 3 letras del apellido.';
    el('manualQueryError').hidden = false;
  }
});

manualDialog.addEventListener('close', () => {
  if (manualDialog.returnValue !== 'confirm') return;
  const q = el('manualQuery').value.trim().toUpperCase();
  setMode('scanner');
  applyFrozenPreview({
    hasPhoto: true,
    late: false,
    observedTime: '07:26:10 (búsqueda manual)',
    studentLabel: 'Registro sintético de padrón',
    studentCode: q.startsWith('EST-') ? q : 'EST-2026-0001',
    sectionLabel: 'Primaria · 1.° Grado · Sección A · Mañana',
    alertTitle: 'Verificación manual sin carnet físico',
    alertDesc: 'Comprueba la fotografía privada del estudiante antes de confirmar su llegada.',
  });
});

openExceptionBtn.addEventListener('click', () => {
  el('excReasonError').hidden = true;
  exceptionDialog.returnValue = '';
  exceptionDialog.showModal();
});

el('exceptionForm').addEventListener('submit', (event) => {
  if (event.submitter && event.submitter.value !== 'confirm') return;
  if (el('excReason').value.trim().length < 10) {
    event.preventDefault();
    el('excReasonError').textContent = 'Documenta un motivo verificable de al menos 10 caracteres.';
    el('excReasonError').hidden = false;
  }
});

el('logFilters').addEventListener('submit', (event) => {
  event.preventDefault();
  showBanner(
    'Aún sin conexión al servicio del colegio',
    'La consulta en vivo del padrón de puerta y el envío de excepciones se activan al integrar los contratos del servidor.',
    { tone: 'neutral' }
  );
});

// Variantes por parámetro URL (?estado=...) sin controles de demo visibles
const estado = new URLSearchParams(window.location.search).get('estado');

if (estado === 'escaneando') {
  applyScanningReadyState();
} else if (estado === 'preview') {
  applyFrozenPreview({
    hasPhoto: true,
    late: false,
    observedTime: '07:24:18',
    studentLabel: 'Registro sintético de padrón',
    studentCode: 'EST-2026-0001',
    sectionLabel: 'Primaria · 1.° Grado · Sección A · Mañana',
    ttl: 28,
  });
} else if (estado === 'tardanza') {
  applyFrozenPreview({
    hasPhoto: true,
    late: true,
    observedTime: '08:06:42',
    studentLabel: 'Registro sintético de padrón',
    studentCode: 'EST-2026-0002',
    sectionLabel: 'Primaria · 3.° Grado · Sección B · Mañana',
    alertTitle: 'Llegada posterior a la hora límite de puntualidad',
    alertDesc: 'El servidor clasificará el ingreso como Tardanza según el horario vigente del turno.',
    ttl: 26,
  });
} else if (estado === 'confirmado') {
  applyConfirmedState({
    confirmedTime: '07:24:21',
    studentLabel: 'Registro sintético de padrón',
    studentCode: 'EST-2026-0001',
    sectionLabel: 'Primaria · 1.° Grado · Sección A · Mañana',
    sectionShort: '1.° A · Mañana',
    punctuality: 'Puntual',
  });
} else if (estado === 'identidad-dudosa') {
  applyFrozenPreview({
    hasPhoto: false,
    late: false,
    observedTime: '07:29:05',
    studentLabel: 'Registro sintético de padrón',
    studentCode: 'EST-2026-0005',
    sectionLabel: 'Secundaria · 2.° Grado · Sección A · Tarde',
    alertTitle: 'Estudiante sin fotografía privada registrada',
    alertDesc: 'Verifica su identidad con el personal responsable o deriva una solicitud de verificación administrativa.',
    doubtful: true,
    ttl: 25,
  });
} else if (estado === 'qr-revocado') {
  opticalChamber.dataset.scannerState = 'error';
  setDayPill('Jornada abierta', 'is-open');
  el('chamberStatusLabel').textContent = 'Lectura rechazada por el servidor';
  el('overlayTitle').textContent = 'Credencial QR revocada o no vigente';
  el('overlayDesc').textContent = 'Este carnet fue anulado o reemplazado por una versión más reciente. No se registró ingreso.';
  showBanner(
    'Carnet QR revocado o ajeno a la institución',
    'El token escaneado está bloqueado. Si el estudiante pertenece al turno actual, utiliza el botón «Sin carnet» para verificar su ficha vigente.',
    { actionLabel: 'Continuar escaneando' }
  );
} else if (estado === 'turno-equivocado') {
  opticalChamber.dataset.scannerState = 'error';
  setDayPill('Jornada abierta', 'is-open');
  el('chamberStatusLabel').textContent = 'Turno no correspondiente';
  el('overlayTitle').textContent = 'Estudiante asignado a otro turno';
  el('overlayDesc').textContent = 'El padrón vigente ubica a este estudiante en Secundaria · Turno Tarde, no en el turno actual.';
  showBanner(
    'El estudiante no pertenece al turno abierto',
    'El ingreso ordinario solo admite estudiantes del turno en curso según su sección anual vigente.',
    { tone: 'warning', actionLabel: 'Reanudar lector' }
  );
} else if (estado === 'duplicado') {
  opticalChamber.dataset.scannerState = 'locked';
  setDayPill('Jornada abierta', 'is-open');
  el('chamberStatusLabel').textContent = 'Ingreso ya registrado hoy';
  el('overlayTitle').textContent = 'Llegada ya confirmada en este turno';
  el('overlayDesc').textContent = 'El servidor conserva el primer ingreso válido del día y bloquea registros duplicados.';
  showBanner(
    'Este estudiante ya cuenta con ingreso confirmado hoy',
    'Registro existente a las 07:19:04 (Puntual). No se generó una segunda entrada.',
    { tone: 'neutral', actionLabel: 'Siguiente estudiante' }
  );
} else if (estado === 'preview-vencido') {
  applyPreviewExpiredState();
} else if (estado === 'sin-camara' || estado === 'permiso-camara') {
  const denied = estado === 'permiso-camara';
  opticalChamber.dataset.scannerState = 'error';
  setDayPill('Jornada abierta', 'is-open');
  el('chamberStatusLabel').textContent = denied ? 'Permiso de cámara denegado' : 'Sin cámara detectada';
  el('overlayTitle').textContent = denied
    ? 'Autoriza el acceso a la cámara en el navegador'
    : 'No se encontró una cámara disponible en este equipo';
  el('overlayDesc').textContent =
    'Puedes habilitar una cámara conectada o continuar registrando llegadas con verificación fotográfica desde «Sin carnet».';
  showBanner(
    denied ? 'Permiso de cámara bloqueado' : 'Equipo sin cámara disponible',
    'El puesto sigue operativo mediante búsqueda manual acotada por código o apellidos.',
    { tone: 'warning' }
  );
} else if (estado === 'jornada-cerrada' || estado === 'no-lectivo') {
  const nonSchool = estado === 'no-lectivo';
  setDayPill(nonSchool ? 'Día no lectivo' : 'Jornada cerrada', 'is-closed');
  toggleContextBtn.disabled = true;
  openManualBtn.disabled = true;
  el('chamberStatusLabel').textContent = nonSchool ? 'Fecha sin clases en calendario' : 'Control ordinario finalizado';
  el('overlayTitle').textContent = nonSchool
    ? 'Hoy figura como día no lectivo en el calendario escolar'
    : 'El horario ordinario de puerta ya cerró';
  el('overlayDesc').textContent = nonSchool
    ? 'No se abren puestos de ingreso ni se generan faltas de ingreso en feriados o suspensiones.'
    : 'Los estudiantes esperados sin registro quedaron identificados como falta de ingreso. Las llegadas posteriores se tramitan como excepción.';
} else if (estado === 'ingresos-dia') {
  setDayPill('Jornada cerrada', 'is-closed');
  setMode('log');
  el('metricExpected').textContent = '120';
  el('metricOnTime').textContent = '108';
  el('metricLate').textContent = '9';
  el('metricMissingLabel').textContent = 'Sin ingreso (NO_ENTRY)';
  el('metricMissing').textContent = '3';
  el('metricQuality').textContent = 'Normal';
  el('logTableBody').innerHTML = `
    <tr>
      <td><strong>Registro sintético 01</strong><br><small>EST-2026-0001</small></td>
      <td>1.° Grado · Sección A</td>
      <td><span class="punctuality-badge is-ontime">Puntual</span></td>
      <td>07:18:40</td>
      <td>QR verificado</td>
    </tr>
    <tr>
      <td><strong>Registro sintético 02</strong><br><small>EST-2026-0002</small></td>
      <td>3.° Grado · Sección B</td>
      <td><span class="punctuality-badge is-late">Tardanza</span></td>
      <td>08:06:42</td>
      <td>QR verificado</td>
    </tr>
    <tr>
      <td><strong>Registro sintético 03</strong><br><small>EST-2026-0003</small></td>
      <td>2.° Grado · Sección A</td>
      <td><span class="day-state-pill is-closed">Sin ingreso</span></td>
      <td>—</td>
      <td>Cierre de turno</td>
    </tr>`;
} else if (estado === 'sin-conexion') {
  const net = el('netPill');
  net.classList.add('is-offline');
  el('netLabel').textContent = 'Sin conexión · Contingencia en papel';
  toggleContextBtn.disabled = true;
  showBanner(
    'Sin conexión con el servidor institucional',
    'No se guardan asistencias locales ni se simula éxito sin red. Aplica la planilla física de contingencia hasta restablecer internet.'
  );
} else if (estado === 'timeout') {
  showBanner(
    'Respuesta interrumpida al confirmar el ingreso',
    'Conservamos la clave de operación para consultar si el servidor alcanzó a registrar la llegada sin duplicarla.',
    { tone: 'warning', actionLabel: 'Consultar estado de la operación' }
  );
} else if (estado === 'servidor') {
  showBanner(
    'Servicio de puerta temporalmente no disponible',
    'Ninguna lectura fue confirmada parcialmente. Espera unos segundos y vuelve a intentar.',
    { actionLabel: 'Reintentar' }
  );
} else if (estado === 'sesion-vencida') {
  toggleContextBtn.disabled = true;
  openManualBtn.disabled = true;
  showBanner(
    'Sesión vencida',
    'Vuelve a iniciar sesión para abrir un puesto de puerta o confirmar llegadas.'
  );
} else if (estado === 'sin-permiso') {
  toggleContextBtn.disabled = true;
  openManualBtn.disabled = true;
  showBanner(
    'Acceso restringido',
    'Tu cuenta no tiene asignación vigente para operar este punto y turno de puerta.'
  );
}
