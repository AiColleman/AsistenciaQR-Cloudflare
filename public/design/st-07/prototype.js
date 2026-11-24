const el = (id) => document.getElementById(id);
const sidebar = el('sidebar');
const menuButton = el('menuButton');
const sidebarBackdrop = el('sidebarBackdrop');
const settingsToggle = el('settingsToggle');
const settingsChildren = el('settingsChildren');
const narrowScreen = window.matchMedia('(max-width: 820px)');

const yearSelect = el('importYear');
const effectiveDateInput = el('effectiveDate');
const dropZone = el('dropZone');
const fileInput = el('fileInput');
const pickFileBtn = el('pickFileBtn');
const selectedFileCard = el('selectedFileCard');
const selectedFileName = el('selectedFileName');
const selectedFileInfo = el('selectedFileInfo');
const removeFileBtn = el('removeFileBtn');
const errorYear = el('errorYear');
const errorFile = el('errorFile');
const toMappingBtn = el('toMappingBtn');
const mappingBody = el('mappingBody');

const panels = {
  1: el('panelUpload'),
  2: el('panelMapping'),
  3: el('panelReview'),
  4: el('panelResult'),
};

const stepNavs = [el('stepNav1'), el('stepNav2'), el('stepNav3')];
const banner = el('stateBanner');
const bannerTitle = el('stateBannerTitle');
const bannerDesc = el('stateBannerDescription');
const bannerAction = el('stateBannerAction');

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = /\.(csv|xlsx)$/i;

const TARGET_FIELDS = [
  { key: 'student_code', label: 'Código del estudiante', desc: 'Identificador único institucional tratado como texto', required: true },
  { key: 'given_names', label: 'Nombres', desc: 'Conserva acentos y formato original', required: true },
  { key: 'family_names', label: 'Apellidos', desc: 'Apellidos completos del estudiante', required: true },
  { key: 'level', label: 'Nivel', desc: 'Primaria o Secundaria según catálogo', required: true },
  { key: 'grade', label: 'Grado', desc: 'Grado configurado para el nivel', required: true },
  { key: 'section', label: 'Sección', desc: 'Sección anual; determina el turno automáticamente', required: true },
  { key: 'document_number', label: 'Documento (DNI)', desc: 'Dato opcional de identificación', required: false },
  { key: 'shift', label: 'Turno (verificación)', desc: 'Opcional; se valida contra la sección configurada', required: false },
];

let selectedFile = null;
let detectedHeaders = [];
let currentStep = 1;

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

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function showBanner(title, description, options = {}) {
  bannerTitle.textContent = title;
  bannerDesc.textContent = description;
  banner.classList.toggle('is-neutral', Boolean(options.neutral));
  if (options.actionLabel) {
    bannerAction.textContent = options.actionLabel;
    bannerAction.hidden = false;
  } else {
    bannerAction.hidden = true;
  }
  banner.hidden = false;
}

function hideBanner() {
  banner.hidden = true;
}

function setStep(step) {
  currentStep = step;
  for (const [key, panel] of Object.entries(panels)) {
    panel.hidden = Number(key) !== step;
  }
  stepNavs.forEach((node, idx) => {
    const num = idx + 1;
    node.classList.toggle('is-current', num === step);
    node.classList.toggle('is-done', num < step || step === 4);
    if (num === step) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  });

  const statusByStep = {
    1: selectedFile ? 'Archivo listo para mapear' : 'Esperando archivo',
    2: 'Mapeando columnas',
    3: 'Revisión pendiente de confirmación',
    4: 'Confirmado por el servidor',
  };
  el('summaryStatus').textContent = statusByStep[step] || 'Esperando archivo';
}

function renderMappingRows() {
  mappingBody.innerHTML = '';
  for (const field of TARGET_FIELDS) {
    const tr = document.createElement('tr');

    const tdField = document.createElement('td');
    const nameEl = document.createElement('span');
    nameEl.className = 'mapping-field-name';
    nameEl.textContent = field.label;
    const descEl = document.createElement('span');
    descEl.className = 'mapping-field-desc';
    descEl.textContent = field.desc;
    tdField.append(nameEl, descEl);

    const tdReq = document.createElement('td');
    const reqBadge = document.createElement('span');
    reqBadge.className = `mapping-req ${field.required ? 'is-required' : 'is-optional'}`;
    reqBadge.textContent = field.required ? 'Obligatorio' : 'Opcional';
    tdReq.append(reqBadge);

    const tdSelect = document.createElement('td');
    const select = document.createElement('select');
    select.className = 'mapping-select';
    select.name = `map_${field.key}`;
    select.setAttribute('aria-label', `Columna del archivo para ${field.label}`);
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = detectedHeaders.length ? 'Seleccionar columna' : 'Se habilitará al leer el archivo';
    select.append(emptyOpt);

    for (const header of detectedHeaders) {
      const opt = document.createElement('option');
      opt.value = header;
      opt.textContent = header;
      select.append(opt);
    }
    tdSelect.append(select);

    tr.append(tdField, tdReq, tdSelect);
    mappingBody.append(tr);
  }
}

function updateSummary() {
  el('summaryYear').textContent = yearSelect.value ? yearSelect.options[yearSelect.selectedIndex].text : 'Sin seleccionar';
  el('summaryFile').textContent = selectedFile ? selectedFile.name : 'Ninguno';
  el('summaryDate').textContent = effectiveDateInput.value || 'Inicio del año';
  toMappingBtn.disabled = !selectedFile;
}

function acceptFile(file) {
  errorFile.hidden = true;
  hideBanner();
  if (!file) return;

  if (!ALLOWED_EXT.test(file.name)) {
    selectedFile = null;
    detectedHeaders = [];
    selectedFileCard.hidden = true;
    errorFile.textContent = 'Formato no permitido. Selecciona un archivo CSV UTF-8 o Excel (.xlsx) sin macros.';
    errorFile.hidden = false;
    updateSummary();
    return;
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    selectedFile = null;
    detectedHeaders = [];
    selectedFileCard.hidden = true;
    errorFile.textContent = 'El archivo está vacío o excede el límite máximo de 10 MB.';
    errorFile.hidden = false;
    updateSummary();
    return;
  }

  selectedFile = file;
  selectedFileName.textContent = file.name;
  selectedFileInfo.textContent = formatBytes(file.size);
  selectedFileCard.hidden = false;
  detectedHeaders = [];

  if (/\.csv$/i.test(file.name)) {
    file.slice(0, 4096).text().then((chunk) => {
      const firstLine = chunk.split(/\r?\n/)[0] || '';
      const sep = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
      detectedHeaders = firstLine
        .split(sep)
        .map((item) => item.replace(/^["'\uFEFF]+|["']+$/g, '').trim())
        .filter(Boolean)
        .slice(0, 30);
      renderMappingRows();
    }).catch(() => {
      renderMappingRows();
    });
  } else {
    renderMappingRows();
  }

  updateSummary();
  setStep(1);
}

pickFileBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => acceptFile(fileInput.files?.[0]));

dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('is-dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('is-dragover');
  acceptFile(event.dataTransfer?.files?.[0]);
});
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fileInput.click();
  }
});

removeFileBtn.addEventListener('click', () => {
  selectedFile = null;
  detectedHeaders = [];
  fileInput.value = '';
  selectedFileCard.hidden = true;
  errorFile.hidden = true;
  renderMappingRows();
  updateSummary();
  setStep(1);
});

yearSelect.addEventListener('change', () => {
  errorYear.hidden = true;
  updateSummary();
});
effectiveDateInput.addEventListener('change', updateSummary);

el('uploadForm').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selectedFile) {
    errorFile.textContent = 'Selecciona un archivo CSV o XLSX antes de continuar.';
    errorFile.hidden = false;
    return;
  }
  renderMappingRows();
  setStep(2);
});

el('backToUploadBtn').addEventListener('click', () => setStep(1));
el('mappingForm').addEventListener('submit', (event) => {
  event.preventDefault();
  setStep(3);
  showBanner(
    'Validación en servidor pendiente de integración',
    'El diagnóstico por fila, la detección de duplicados y el conteo por sección se ejecutarán contra el servidor al conectar esta pantalla.',
    { neutral: true }
  );
});

el('backToMappingBtn').addEventListener('click', () => {
  hideBanner();
  setStep(2);
});

document.querySelectorAll('.class-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.class-tab').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
  });
});

el('openConfirmBtn').addEventListener('click', () => {
  el('dialogYear').textContent = el('summaryYear').textContent;
  el('dialogFile').textContent = el('summaryFile').textContent;
  el('dialogScope').textContent = el('partialConfirmToggle').checked
    ? 'Solo filas válidas seleccionadas'
    : 'Todas las filas válidas del lote';
  el('confirmDialog').showModal();
});

renderMappingRows();
updateSummary();
setStep(1);

// Estados por parámetro de URL para inspección puntual sin controles visibles de demostración.
const state = new URLSearchParams(window.location.search).get('estado');
if (state === 'formato-invalido') {
  errorFile.textContent = 'Archivo rechazado: se detectaron fórmulas activas o un formato no compatible. Exporta el padrón como CSV UTF-8 o XLSX sin macros.';
  errorFile.hidden = false;
  showBanner('Archivo no admitido', 'Por seguridad, el sistema bloquea archivos con macros, fórmulas o encabezados dañados antes de leer las filas.');
} else if (state === 'mapeo') {
  setStep(2);
} else if (state === 'validando') {
  setStep(3);
  el('reviewEmptyTitle').textContent = 'Validando archivo y secciones';
  el('reviewEmptyDescription').textContent = 'Estamos comprobando códigos, duplicados y correspondencia con las secciones del año seleccionado.';
  el('summaryStatus').textContent = 'Validando filas';
} else if (state === 'revision') {
  setStep(3);
} else if (state === 'conflicto-preview') {
  setStep(3);
  showBanner('El padrón cambió desde la vista previa', 'Una o más filas fueron modificadas en el servidor después de validar el archivo. Vuelve a generar la vista previa antes de confirmar.', { actionLabel: 'Volver a validar' });
  el('summaryStatus').textContent = 'Vista previa desactualizada';
} else if (state === 'reintento') {
  setStep(3);
  showBanner('Confirmación interrumpida', 'No se recibió respuesta a tiempo. Puedes reintentar de forma segura sin duplicar estudiantes ni asignaciones.', { actionLabel: 'Reintentar confirmación' });
  el('summaryStatus').textContent = 'Pendiente de recuperación';
} else if (state === 'detenido') {
  setStep(3);
  showBanner('Proceso detenido', 'La confirmación del lote se detuvo antes de finalizar. Ningún cambio parcial quedó aplicado sin confirmación.', { actionLabel: 'Revisar lote' });
  el('summaryStatus').textContent = 'Trabajo detenido';
} else if (state === 'confirmado') {
  setStep(4);
} else if (state === 'ano-cerrado') {
  pickFileBtn.disabled = true;
  yearSelect.disabled = true;
  effectiveDateInput.disabled = true;
  showBanner('Año lectivo cerrado', 'No es posible importar ni modificar el padrón de un año cerrado. Selecciona un año abierto en el padrón.', { neutral: true });
  el('summaryStatus').textContent = 'Solo consulta';
} else if (state === 'sin-conexion') {
  showBanner('Sin conexión', 'Restablece la conexión a internet para cargar y validar el archivo del padrón.', { actionLabel: 'Reintentar' });
  el('summaryStatus').textContent = 'Sin conexión';
} else if (state === 'sesion-vencida') {
  pickFileBtn.disabled = true;
  showBanner('Sesión vencida', 'Tu sesión expiró. Inicia sesión nuevamente para continuar con la importación del padrón.', { actionLabel: 'Iniciar sesión' });
  el('summaryStatus').textContent = 'Sesión vencida';
} else if (state === 'sin-permiso') {
  pickFileBtn.disabled = true;
  showBanner('Acceso restringido', 'La importación del padrón está reservada al perfil de administración vigente.');
  el('summaryStatus').textContent = 'Sin permiso';
}
