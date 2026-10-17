/* Real identity transport; credentials are never persisted by this client. */
var SchoolLogin = (function () {
  'use strict';
  const roleLabels = { ADMIN:'Administración', TEACHER:'Docencia', CONTROL_STAFF:'Control de ingreso', GUARDIAN:'Familias' };
  function isSession(value) {
    return value && typeof value.accountId === 'string' &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value.accountId) &&
      Array.isArray(value.roles) && value.roles.every((role) => Object.hasOwn(roleLabels, role)) &&
      typeof value.mfaRequired === 'boolean' && typeof value.mfaVerified === 'boolean' &&
      typeof value.expiresAt === 'string' && Date.parse(value.expiresAt) > Date.now() &&
      Object.keys(value).every((key) => ['accountId','roles','mfaRequired','mfaVerified','expiresAt'].includes(key));
  }
  function createClient(fetcher) {
    async function request(path, body, mode) {
      let response;
      try {
        response = await fetcher('/api/v1/' + path, {
          method:body === undefined ? 'GET' : 'POST', credentials:'same-origin', cache:'no-store',
          headers:body === undefined ? { Accept:'application/json' } : { Accept:'application/json', 'Content-Type':'application/json' },
          ...(body === undefined ? {} : { body:JSON.stringify(body) }),
        });
      } catch { return { state:'offline' }; }
      if (response.status === 401 || response.status === 403) return { state:mode === 'me' || mode === 'logout' ? 'anonymous' : 'invalid' };
      if (response.status === 429) {
        const seconds = Number(response.headers.get('retry-after'));
        return { state:'rate-limited', retryAfter:Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds,86400) : 0 };
      }
      if (!response.ok) return { state:response.status === 422 ? 'validation' : 'unavailable' };
      let value;
      try { value = await response.json(); } catch { return { state:'unavailable' }; }
      if (mode === 'logout') return { state:value && value.status === 'OK' ? 'anonymous' : 'unavailable' };
      return isSession(value) ? { state:'authenticated', session:value } : { state:'unavailable' };
    }
    return {
      login:(email,password) => request('auth/login',{ email,password },'login'),
      me:() => request('me',undefined,'me'),
      logout:() => request('auth/logout',{},'logout'),
    };
  }

  function init(doc) {
    const api = createClient(window.fetch.bind(window));
    const form = doc.getElementById('preview-form');
    const email = doc.getElementById('email');
    const password = doc.getElementById('password');
    const submit = doc.getElementById('login-submit');
    let activeView = 'login', operation = 0, transition = 0, busy = false, hadSession = false;
    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function clearPassword() {
      password.value = '';
      password.type = 'password';
      const toggle = doc.getElementById('password-toggle');
      toggle.setAttribute('aria-pressed','false');
      toggle.setAttribute('aria-label','Mostrar contraseña');
    }
    const messages = {
      invalid:'No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo.',
      validation:'Ingresa un correo válido y tu contraseña para continuar.',
      'rate-limited':'Has realizado varios intentos. Espera antes de volver a intentarlo.',
      offline:'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
      unavailable:'El acceso no está disponible temporalmente. Inténtalo más tarde.',
      expired:'Tu sesión terminó. Inicia sesión nuevamente para continuar.',
    };
    function feedback(id,text,tone) {
      const target = doc.getElementById(id);
      target.getAnimations().forEach((animation) => animation.cancel());
      target.textContent = text || '';
      target.dataset.tone = tone || 'error';
      if (text && !reduced()) target.animate([{ opacity:0 },{ opacity:1 }],{ duration:160 });
    }
    function loading(value) {
      busy = value;
      submit.disabled = value;
      submit.dataset.loading = String(value);
      submit.querySelector('.button-label').textContent = value ? 'Verificando…' : 'Iniciar sesión';
      form.setAttribute('aria-busy',String(value));
      doc.querySelectorAll('[data-show-view]').forEach((button) => { button.disabled = value; });
    }
    async function showView(name) {
      if (activeView === name) return;
      const next = doc.querySelector('[data-view="' + name + '"]');
      const previous = doc.querySelector('[data-view="' + activeView + '"]');
      if (!next) return;
      const version = ++transition;
      previous.getAnimations().forEach((animation) => animation.cancel());
      if (!reduced()) {
        const exit = previous.animate([{ opacity:1 },{ opacity:0 }],{ duration:90,fill:'forwards' });
        await exit.finished.catch(() => {});
        if (version !== transition) return;
        exit.cancel();
      }
      if (version !== transition) return;
      previous.hidden = true;
      next.hidden = false;
      activeView = name;
      const heading = next.querySelector('.view-title');
      doc.querySelector('.access').setAttribute('aria-labelledby',heading.id);
      if (!reduced()) next.animate([{ opacity:0,transform:'translateX(7px)' },{ opacity:1,transform:'none' }],{ duration:200,easing:'cubic-bezier(0.16,1,0.3,1)' });
      heading.focus({ preventScroll:true });
    }
    async function render(result) {
      if (result.state === 'authenticated') {
        hadSession = true;
        clearPassword();
        const pendingMfa = result.session.mfaRequired && !result.session.mfaVerified;
        doc.getElementById('session-title').textContent = pendingMfa ? 'Verificación adicional' : 'Sesión iniciada';
        doc.getElementById('session-message').textContent = pendingMfa
          ? 'Tu identidad fue verificada. Debes completar MFA antes de acceder a funciones protegidas.'
          : 'Tu identidad y los roles vigentes de tu cuenta fueron verificados por el servidor.';
        doc.getElementById('session-next-step').textContent = pendingMfa
          ? 'La pantalla de verificación adicional aún no está habilitada.'
          : 'El espacio de trabajo para tu contexto aún no está habilitado.';
        const list = doc.getElementById('session-roles');
        list.replaceChildren();
        result.session.roles.forEach((role) => { const item = doc.createElement('li'); item.textContent = roleLabels[role]; list.appendChild(item); });
        feedback('session-feedback','');
        await showView('session');
      } else if (result.state === 'anonymous') {
        const expired = hadSession;
        hadSession = false;
        clearPassword();
        doc.getElementById('session-roles').replaceChildren();
        await showView('login');
        if (expired) feedback('login-feedback',messages.expired,'notice');
      } else {
        feedback(activeView === 'session' ? 'session-feedback' : 'login-feedback',messages[result.state] || messages.unavailable);
      }
    }
    form.addEventListener('submit',async (event) => {
      event.preventDefault();
      if (busy) return;
      email.removeAttribute('aria-invalid'); password.removeAttribute('aria-invalid');
      feedback('login-feedback','');
      if (!email.value.trim() || !email.validity.valid || !password.value || password.value.length > 256) {
        const field = !email.value.trim() || !email.validity.valid ? email : password;
        field.setAttribute('aria-invalid','true'); feedback('login-feedback',messages.validation); field.focus(); return;
      }
      const version = ++operation;
      loading(true);
      const request = api.login(email.value.trim(),password.value);
      clearPassword();
      const result = await request;
      if (version !== operation) return;
      loading(false);
      await render(result);
    });
    doc.getElementById('password-toggle').addEventListener('click',(event) => {
      const reveal = password.type === 'password';
      password.type = reveal ? 'text' : 'password';
      event.currentTarget.setAttribute('aria-pressed',String(reveal));
      event.currentTarget.setAttribute('aria-label',reveal ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
    doc.querySelectorAll('[data-show-view]').forEach((button) => button.addEventListener('click',() => {
      if (!busy) showView(button.dataset.showView);
    }));
    doc.getElementById('recovery-form').addEventListener('submit',(event) => {
      event.preventDefault();
      feedback('recovery-feedback','La recuperación aún no está habilitada. Solicita ayuda a la institución.','notice');
    });
    doc.getElementById('invitation-help').addEventListener('click',() => {
      feedback('activation-feedback','La activación asistida aún no está habilitada. Solicita ayuda a la institución.','notice');
    });
    doc.getElementById('logout-button').addEventListener('click',async (event) => {
      if (busy) return;
      const version = ++operation;
      const button = event.currentTarget;
      busy = true; button.disabled = true; button.textContent = 'Cerrando sesión…';
      const result = await api.logout();
      if (version !== operation) return;
      busy = false; button.disabled = false; button.textContent = 'Cerrar sesión';
      await render(result);
      if (result.state === 'anonymous') feedback('login-feedback','La sesión se cerró.','notice');
    });
    const initial = ++operation;
    api.me().then((result) => { if (initial === operation) render(result); });
  }
  return { createClient,init };
})();
if (typeof document !== 'undefined' && document) SchoolLogin.init(document);
