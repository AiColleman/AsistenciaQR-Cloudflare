(() => {
  'use strict';
  const flows = {
    invitation: [
      ['default','Invitación vigente'], ['expired','Invitación vencida o utilizada'],
      ['not-received','Invitación no recibida'], ['invalid','Error en el formulario'],
      ['loading','Procesando'], ['success','Confirmación de muestra'],
      ['unavailable','Servicio no disponible'], ['offline','Sin conexión']
    ],
    recovery: [
      ['default','Solicitar recuperación'], ['generic','Respuesta genérica'],
      ['not-received','Correo no recibido'], ['expired','Enlace vencido o utilizado'],
      ['assisted','Recuperación asistida'], ['loading','Procesando'],
      ['unavailable','Servicio no disponible'], ['offline','Sin conexión']
    ],
    reset: [
      ['default','Nueva contraseña'], ['expired','Enlace vencido o utilizado'],
      ['invalid','Error en el formulario'], ['assisted','Recuperación asistida'],
      ['loading','Procesando'], ['success','Confirmación de muestra'],
      ['unavailable','Servicio no disponible'], ['offline','Sin conexión']
    ],
    setup: [
      ['default','Configurar aplicación'], ['invalid-code','Código inválido'],
      ['assisted','Recuperación asistida'], ['expired-session','Sesión vencida'],
      ['forbidden','Acceso no autorizado'], ['conflict','Solicitud ya procesada'],
      ['loading','Procesando'], ['success','Confirmación de muestra'],
      ['unavailable','Servicio no disponible'], ['offline','Sin conexión']
    ],
    mfa: [
      ['default','Ingresar código'], ['invalid-code','Código inválido'],
      ['assisted','Recuperación asistida'], ['expired-session','Sesión vencida'],
      ['forbidden','Acceso no autorizado'], ['conflict','Solicitud ya procesada'],
      ['loading','Procesando'], ['success','Confirmación de muestra'],
      ['unavailable','Servicio no disponible'], ['offline','Sin conexión']
    ]
  };
  const messages = {
    expired:['Este enlace ya no está disponible','Puede haber vencido o haberse utilizado. Solicita una nueva invitación o indicaciones a la institución.'],
    'not-received':['¿Aún no recibiste el correo?','Revisa correo no deseado. Si no lo encuentras, solicita ayuda a la institución.'],
    invalid:['Revisa los datos','Comprueba los campos e inténtalo nuevamente.'],
    generic:['Revisa tu correo','Si los datos corresponden a una cuenta, recibirás las indicaciones por el canal disponible.'],
    assisted:['Estamos para ayudarte','Comunícate con la institución para recibir orientación sobre tu acceso.'],
    'invalid-code':['No pudimos verificar el código','Revisa el código de tu aplicación e inténtalo de nuevo.'],
    'expired-session':['Tu sesión terminó','Vuelve a iniciar sesión para continuar con la verificación.'],
    forbidden:['No es posible continuar','Tu cuenta no tiene acceso a esta acción. Solicita orientación a la institución.'],
    conflict:['Esta solicitud ya fue procesada','Actualiza el estado o solicita ayuda si necesitas continuar.'],
    loading:['Estamos procesando tu solicitud','Espera un momento. No necesitas volver a enviarla.'],
    success:['Ejemplo de confirmación','Esta vista solo muestra cómo se comunicaría una confirmación del servidor.'],
    unavailable:['El servicio no está disponible','Inténtalo de nuevo más tarde o solicita ayuda a la institución.'],
    offline:['La conexión se interrumpió','Revisa tu conexión y vuelve a intentarlo cuando esté disponible.']
  };
  const flow = document.getElementById('flow');
  const scenario = document.getElementById('scenario');
  const views = [...document.querySelectorAll('[data-view]')];
  function showState() {
    const active = views.find(view => view.dataset.view === flow.value);
    const state = scenario.value;
    const notice = active.querySelector('[data-notice]');
    const info = messages[state];
    notice.hidden = !info;
    if (info) {
      notice.querySelector('[data-notice-title]').textContent = info[0];
      notice.querySelector('[data-notice-copy]').textContent = state === 'expired' && flow.value !== 'invitation'
        ? 'Puede haber vencido o haberse utilizado. Solicita nuevas indicaciones para recuperar tu acceso.' : info[1];
      notice.dataset.tone = ['generic','assisted','loading','success'].includes(state) ? 'neutral' : 'error';
      notice.querySelector('.notice-icon').textContent = ['generic','assisted','loading','success'].includes(state) ? 'i' : '!';
    }
    const primary = active.querySelector('.primary');
    primary.disabled = state === 'loading';
    active.querySelectorAll('input').forEach(input => { input.value = ''; });
  }
  function showFlow() {
    views.forEach(view => { view.hidden = view.dataset.view !== flow.value; });
    scenario.replaceChildren(...flows[flow.value].map(([value,label]) => new Option(label,value)));
    showState();
  }
  flow.addEventListener('change',showFlow);
  scenario.addEventListener('change',showState);
  document.querySelectorAll('[data-state]').forEach(button => button.addEventListener('click',() => {
    scenario.value = button.dataset.state;
    showState();
  }));
  document.querySelectorAll('.sample-form').forEach(form => form.addEventListener('submit',event => {
    event.preventDefault();
    scenario.value = form.dataset.form === 'recovery' ? 'generic' : ['mfa','setup'].includes(form.dataset.form) ? 'invalid-code' : 'success';
    showState();
  }));
  showFlow();
})();
