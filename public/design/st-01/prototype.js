/* Design review only: no credentials are sent, authenticated or stored. */
(() => {
  const genericFailure = {
    title: 'No pudimos iniciar sesión',
    message: 'Verifica tus datos e inténtalo de nuevo. Si necesitas ayuda, comunícate con la administración del colegio.',
    disabled: false, label: 'Iniciar sesión'
  };
  const states = {
    ready: { title: '', message: '', disabled: false, label: 'Iniciar sesión' },
    loading: { title: '', message: '', disabled: true, label: 'Verificando acceso…' },
    invalid: { ...genericFailure },
    disabled: { ...genericFailure },
    'rate-limited': { title: 'Espera antes de reintentar', message: 'El acceso está temporalmente en espera. Podrás intentarlo nuevamente cuando termine el período indicado por el servicio.', disabled: true, label: 'Acceso temporalmente en espera' },
    offline: { title: 'No hay conexión', message: 'Revisa tu conexión e inténtalo nuevamente. No se ha iniciado una sesión.', disabled: false, label: 'Volver a intentar' },
    unavailable: { title: 'No pudimos conectar con el servicio', message: 'El servicio no está disponible en este momento. Inténtalo de nuevo más tarde.', disabled: false, label: 'Volver a intentar' },
    expired: { title: 'Vuelve a iniciar sesión', message: 'Tu sesión terminó. Ingresa nuevamente para continuar con tu cuenta.', disabled: false, label: 'Iniciar sesión' }
  };
  function validate(email, passwordPresent) {
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    return { email: validEmail ? '' : 'Ingresa un correo electrónico válido.',
      password: passwordPresent ? '' : 'Ingresa tu contraseña.', valid: validEmail && passwordPresent };
  }
  globalThis.ST01Design = { states, validate };
  if (typeof document === 'undefined') return;
  const element = (id) => document.getElementById(id);
  let currentState = 'ready';

  function clearErrors() {
    for (const field of ['email', 'password']) {
      element(field + '-error').hidden = true;
      element(field + '-error').textContent = '';
      element(field).setAttribute('aria-invalid', 'false');
    }
  }
  function applyState(name) {
    if (!states[name]) return;
    currentState = name;
    const state = states[name];
    clearErrors();
    element('review-state').value = name;
    element('state-message').hidden = !state.title;
    element('state-title').textContent = state.title;
    element('state-copy').textContent = state.message;
    element('login-form').setAttribute('aria-busy', String(name === 'loading'));
    for (const id of ['email', 'password', 'submit', 'toggle-password', 'recovery', 'activation']) element(id).disabled = state.disabled;
    element('submit-label').textContent = state.label;
    element('spinner').hidden = name !== 'loading';
    element('submit-arrow').hidden = name === 'loading';
    element('review-note').textContent = 'Vista de diseño. El acceso real se integrará después de la aprobación.';
  }
  element('review-state').addEventListener('change', (event) => applyState(event.target.value));
  element('toggle-password').addEventListener('click', () => {
    const shown = element('password').type === 'password';
    element('password').type = shown ? 'text' : 'password';
    element('toggle-password').textContent = shown ? 'Ocultar' : 'Mostrar';
    element('toggle-password').setAttribute('aria-label', shown ? 'Ocultar contraseña' : 'Mostrar contraseña');
    element('toggle-password').setAttribute('aria-pressed', String(shown));
  });
  for (const field of ['email', 'password']) element(field).addEventListener('input', clearErrors);
  element('login-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (states[currentState].disabled) return;
    clearErrors();
    const result = validate(element('email').value, element('password').value.length > 0);
    for (const field of ['email', 'password']) {
      element(field + '-error').hidden = !result[field];
      element(field + '-error').textContent = result[field];
      element(field).setAttribute('aria-invalid', String(Boolean(result[field])));
    }
    if (!result.valid) { element(result.email ? 'email' : 'password').focus(); return; }
    element('password').value = '';
    element('review-note').textContent = 'No se enviaron datos ni se inició sesión. Esta propuesta está pendiente de aprobación e integración.';
  });
  element('recovery').addEventListener('click', () => {
    element('review-note').textContent = 'Referencia de navegación: recuperación de acceso (ST-02). Esta revisión no envía correos.';
  });
  element('activation').addEventListener('click', () => {
    element('review-note').textContent = 'Referencia de navegación: activación por invitación (ST-02). Esta revisión no crea cuentas.';
  });
  applyState('ready');
})();
