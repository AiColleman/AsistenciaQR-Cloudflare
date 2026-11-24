const element = (id) => document.getElementById(id);
const sidebar = element('sidebar');
const menuButton = element('menuButton');
const sidebarBackdrop = element('sidebarBackdrop');
const settingsToggle = element('settingsToggle');
const settingsChildren = element('settingsChildren');
const narrowScreen = window.matchMedia('(max-width: 820px)');
const importButton = element('openImport');

function setMenu(open, restoreFocus = false) {
  document.body.classList.toggle('nav-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
  sidebarBackdrop.hidden = !open;
  sidebar.inert = narrowScreen.matches && !open;
  if (open) settingsToggle.focus();
  if (restoreFocus) menuButton.focus();
}

function setStatus(title, description) {
  element('rosterStatusTitle').textContent = title;
  element('rosterStatusDescription').textContent = description;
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

element('rosterFilters').addEventListener('submit', (event) => {
  event.preventDefault();
  setStatus('Consulta no disponible', 'La consulta estará disponible cuando se conecten los datos del colegio.');
});

importButton.addEventListener('click', () => element('importDialog').showModal());

const states = new Map([
  ['cargando', ['Cargando el padrón', 'Espera mientras se consultan los estudiantes.']],
  ['sin-resultados', ['No hay coincidencias', 'Cambia el nombre, el código o los filtros de búsqueda.']],
  ['ano-cerrado', ['Año cerrado', 'El padrón de este año está disponible para consulta histórica.']],
  ['error', ['No se pudo consultar el padrón', 'Vuelve a realizar la búsqueda en unos momentos.']],
  ['sin-conexion', ['Sin conexión', 'Restablece la conexión para consultar el padrón.']],
  ['sesion-vencida', ['Sesión vencida', 'Inicia sesión nuevamente para consultar el padrón.']],
  ['sin-permiso', ['Acceso restringido', 'La consulta requiere permiso de administración.']],
]);

const state = new URLSearchParams(window.location.search).get('estado');
const message = states.get(state);
if (message) setStatus(...message);
importButton.disabled = ['ano-cerrado', 'sesion-vencida', 'sin-permiso'].includes(state);
