const monthTitle = document.querySelector('#month-title');
const grid = document.querySelector('#calendar-grid');
const dateTitle = document.querySelector('#selected-date');
const dayType = document.querySelector('#day-type');
const changeDate = document.querySelector('#change-date');
const level = document.querySelector('#level');
const notice = document.querySelector('#notice');
let shownMonth = new Date(2026, 3, 1);
let selectedDate = new Date(2026, 3, 15);
const monthFormat = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
function dateValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function classification(date) {
  if (date.getFullYear() === 2026 && date.getMonth() === 3 && date.getDate() === 10) return 'Feriado de ejemplo';
  if (date.getFullYear() === 2026 && date.getMonth() === 3 && date.getDate() === 22) return 'Suspensión de ejemplo';
  return date.getDay() === 0 || date.getDay() === 6 ? 'Fin de semana · ejemplo' : 'Día lectivo · ejemplo';
}
function renderCalendar() {
  monthTitle.textContent = monthFormat.format(shownMonth);
  dateTitle.textContent = dateFormat.format(selectedDate);
  dayType.textContent = classification(selectedDate);
  changeDate.value = dateValue(selectedDate);
  grid.replaceChildren();
  const firstDay = (shownMonth.getDay() + 6) % 7;
  const total = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0).getDate();
  for (let index = 0; index < firstDay; index += 1) {
    const blank = document.createElement('span');
    blank.className = 'blank';
    grid.append(blank);
  }
  for (let day = 1; day <= total; day += 1) {
    const date = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), day);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = day;
    button.setAttribute('aria-label', `${dateFormat.format(date)}, ${classification(date)}`);
    button.setAttribute('aria-pressed', String(dateValue(date) === dateValue(selectedDate)));
    if (date.getDay() === 0 || date.getDay() === 6) button.classList.add('weekend');
    if (date.getFullYear() === 2026 && date.getMonth() === 3 && (day === 10 || day === 22)) button.classList.add('has-marker');
    if (date.getFullYear() === 2026 && date.getMonth() === 3 && day === 22) button.classList.add('suspended');
    button.addEventListener('click', () => { selectedDate = date; renderCalendar(); });
    grid.append(button);
  }
}
document.querySelector('#previous-month').addEventListener('click', () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1); renderCalendar(); });
document.querySelector('#next-month').addEventListener('click', () => { shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1); renderCalendar(); });
level.addEventListener('change', () => { document.querySelector('#selected-level').textContent = level.options[level.selectedIndex].text; });
const states = {
  loading: ['Cargando calendario', 'Espera mientras se consulta la información.'],
  empty: ['Sin configuración', 'Aún no hay horarios configurados para este turno de ejemplo.'],
  invalid: ['Revisa el horario', 'La apertura no puede ser posterior al cierre.'],
  retroactive: ['Esta fecha ya pasó', 'Revisa y previsualiza el impacto antes de confirmar una suspensión retroactiva.'],
  overlap: ['Excepciones en conflicto', 'Hay condiciones contradictorias con igual precedencia. Revisa su alcance.'],
  server: ['No se pudo cargar la información', 'Intenta nuevamente cuando el servicio esté disponible.'],
  offline: ['Sin conexión', 'Comprueba tu conexión antes de volver a intentar.'],
  session: ['Tu sesión ha vencido', 'Inicia sesión nuevamente para continuar.'],
  permission: ['No tienes permiso para esta acción', 'Solicita acceso a la administración del colegio.'],
  conflict: ['La configuración cambió', 'Actualiza y revisa la versión más reciente antes de confirmar.'],
  success: ['Confirmación de ejemplo', 'No se guardaron cambios reales.']
};
function showNotice(title, detail) {
  notice.replaceChildren();
  const heading = document.createElement('strong');
  const text = document.createElement('p');
  heading.textContent = title;
  text.textContent = detail;
  notice.append(heading, text);
  notice.hidden = false;
}
document.querySelector('#scenario').addEventListener('change', event => {
  const state = event.target.value;
  notice.hidden = !states[state];
  document.querySelector('#content-area').hidden = ['loading', 'server', 'offline', 'session', 'permission'].includes(state);
  if (states[state]) showNotice(...states[state]);
});
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal()));
const changeDialog = document.querySelector('#change-dialog');
const previewDialog = document.querySelector('#preview-dialog');
changeDialog.addEventListener('close', () => {
  if (changeDialog.returnValue !== 'preview') return;
  document.querySelector('#preview-date').textContent = changeDate.value || 'Sin fecha';
  document.querySelector('#preview-context').textContent = document.querySelector('#change-context').value;
  previewDialog.showModal();
});
previewDialog.addEventListener('close', () => {
  if (previewDialog.returnValue === 'back') changeDialog.showModal();
  if (previewDialog.returnValue === 'confirm') showNotice('Confirmación de ejemplo', 'No se guardaron cambios reales.');
});
renderCalendar();
