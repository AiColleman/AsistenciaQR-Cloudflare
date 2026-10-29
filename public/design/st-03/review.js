const scenario = document.querySelector('#scenario');
const notice = document.querySelector('#notice');
const table = document.querySelector('#table-wrap');
const empty = document.querySelector('#empty-state');
const states = {
  loading: ['Cargando estructura', 'Espera mientras se obtiene la información del año.'],
  duplicate: ['Esta sección ya existe', 'Revisa el año, grado y nombre de la sección antes de continuar.'],
  occupied: ['El salón ya está ocupado', 'Elige otro salón o revisa el turno y las fechas que se superponen.'],
  closed: ['Año escolar cerrado', 'Puedes consultar su información; la edición no está disponible.'],
  used: ['Este registro tiene historial', 'Desactivarlo conserva la información anterior. Revisa el impacto antes de confirmar.'],
  field: ['Revisa los datos ingresados', 'Completa los campos necesarios y corrige las fechas antes de continuar.'],
  server: ['No se pudo cargar la información', 'Intenta de nuevo cuando el servicio esté disponible.'],
  offline: ['Sin conexión', 'Comprueba tu conexión antes de volver a intentar.'],
  session: ['Tu sesión ha vencido', 'Inicia sesión nuevamente para continuar.'],
  permission: ['No tienes permiso para esta acción', 'Solicita acceso a la administración del colegio.'],
  conflict: ['La información cambió', 'Actualiza y revisa los datos antes de volver a confirmar.'],
  preview: ['Revisión de ejemplo', 'Esta propuesta no envía ni guarda información. En el sistema real podrás revisar antes de confirmar.'],
  success: ['Confirmación de ejemplo', 'En el sistema real el éxito se mostrará después de la respuesta del servidor. Aquí no se guardó ningún cambio.']
};
function updateScenario() {
  const state = scenario.value;
  const hideTable = ['empty', 'loading', 'server', 'offline', 'session', 'permission'].includes(state);
  table.hidden = hideTable;
  empty.hidden = state !== 'empty';
  notice.hidden = !states[state];
  if (states[state]) {
    notice.replaceChildren();
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    [title.textContent, detail.textContent] = states[state];
    notice.append(title, detail);
  }
}
scenario.addEventListener('change', updateScenario);
document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal());
});
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'review') {
      notice.hidden = false;
      notice.replaceChildren();
      const title = document.createElement('strong');
      const detail = document.createElement('p');
      [title.textContent, detail.textContent] = states.preview;
      notice.append(title, detail);
      notice.scrollIntoView({block: 'nearest'});
    }
  });
});
const levelFilter = document.querySelector('#level-filter');
const gradeFilter = document.querySelector('#grade-filter');
function filterRows() {
  let visible = 0;
  document.querySelectorAll('#rows tr').forEach(row => {
    const matches = (levelFilter.selectedIndex === 0 || row.dataset.level === levelFilter.value) &&
      (gradeFilter.selectedIndex === 0 || row.dataset.grade === gradeFilter.value);
    row.hidden = !matches;
    if (matches) visible += 1;
  });
  document.querySelector('#no-results').hidden = visible > 0;
}
levelFilter.addEventListener('change', filterRows);
gradeFilter.addEventListener('change', filterRows);
