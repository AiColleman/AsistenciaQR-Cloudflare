/* ST-04 uses authenticated reads and server-issued proposals; no demonstration state is persisted. */
var SchoolCalendar = (function () {
  'use strict';
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  const integer = value => Number.isInteger(value) && value >= 0;
  const time = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value);
  const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
  const schedule = value => object(value) && uuid(value.id) && uuid(value.shiftId) && date(value.effectiveFrom) && (value.effectiveTo === null || date(value.effectiveTo)) && ['openTime','lateFrom','closeTime'].every(key => time(value[key])) && integer(value.version) && typeof value.status === 'string';
  const day = value => object(value) && date(value.date) && typeof value.isSchoolDay === 'boolean' && typeof value.dayType === 'string' && (value.reason === null || typeof value.reason === 'string');
  function validData(value,schoolId) {
    return object(value) && value.schoolId === schoolId && date(value.schoolDay) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) && integer(value.revision) &&
      object(value.academicYear) && uuid(value.academicYear.id) && typeof value.academicYear.name === 'string' && date(value.academicYear.startDate) && date(value.academicYear.endDate) &&
      Array.isArray(value.shifts) && value.shifts.every(shift => object(shift) && uuid(shift.id) && typeof shift.label === 'string' && Array.isArray(shift.days) && shift.days.every(day) &&
        (shift.current === null || schedule(shift.current)) && Array.isArray(shift.upcoming) && shift.upcoming.every(schedule) && Array.isArray(shift.agenda) && shift.agenda.every(day)) &&
      Array.isArray(value.schedules) && value.schedules.every(schedule) && Array.isArray(value.history) && value.history.every(item => object(item) && uuid(item.id) && typeof item.author === 'string' && Number.isFinite(Date.parse(item.committedAt)) && object(item.input) && object(item.result) && integer(item.result.revision));
  }
  function failure(state,extra) { return Object.assign(new Error(state),{state},extra || {}); }
  function message(error) {
    const codes = {
      PAST_DATE:'Esta fecha ya pasó. Escoge una fecha desde hoy en adelante.',
      VERSION_CONFLICT:'La configuración cambió mientras revisabas. Actualiza la vista previa antes de confirmar.',
      PREVIEW_EXPIRED:'La vista previa venció. Actualízala y revisa el cambio nuevamente.',
      ATTENDANCE_IMPACT_CONFLICT:'Existen registros de asistencia. El cambio necesita revisión y no se ha aplicado.',
      YEAR_NOT_OPEN:'Configura un año escolar abierto en Estructura escolar para continuar.',
      YEAR_AMBIGUOUS:'Hay más de un año escolar abierto. Revisa Estructura escolar.',
      IDEMPOTENCY_CONFLICT:'La clave de esta operación corresponde a otros datos. Actualiza antes de continuar.',
    };
    if (error && error.ambiguous) return 'No pudimos confirmar el resultado. Reintenta la misma operación para recuperar su resultado sin duplicarla.';
    return codes[error && error.code] || {expired:'Tu sesión terminó. Vuelve a iniciar sesión.',forbidden:'No tienes permiso o falta completar la verificación adicional.',offline:'La conexión se interrumpió. Comprueba tu conexión y vuelve a intentar.',conflict:'Los datos cambiaron. Actualiza la vista previa y revisa el cambio.',invalid:'Revisa la fecha, el turno y los horarios antes de continuar.',unavailable:'No pudimos cargar o confirmar los datos. Vuelve a intentar.'}[error && error.state] || 'No pudimos completar la operación.';
  }
  function createClient(fetcher,schoolId,keyFactory) {
    const key = keyFactory || (() => crypto.randomUUID());
    async function request(path,options,writing,month) {
      const query = new URLSearchParams({schoolId}); if (month) query.set('month',month);
      let response;
      try { response = await fetcher(`/api/v1${path}?${query}`,{method:'GET',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'},...options}); }
      catch (error) { throw failure(error && error.name === 'AbortError' ? 'cancelled' : 'offline',{ambiguous:!!writing}); }
      if ([401,403].includes(response.status)) throw failure(response.status === 401 ? 'expired' : 'forbidden');
      let body;
      try { body = await response.json(); } catch { throw failure('unavailable',{ambiguous:!!writing && (response.ok || response.status >= 500)}); }
      if (!response.ok) throw failure(response.status === 409 ? 'conflict' : [400,422].includes(response.status) ? 'invalid' : 'unavailable',{code:object(body) && object(body.error) ? body.error.code : '',ambiguous:!!writing && response.status >= 500});
      if (!object(body)) throw failure('unavailable',{ambiguous:!!writing});
      return body;
    }
    function operation(path,input,validate) {
      const body = JSON.stringify(input), idempotencyKey = key();
      return {async run() {
        const result = await request(path,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json','Idempotency-Key':idempotencyKey},body},true);
        if (!validate(result)) throw failure('unavailable',{ambiguous:true});
        return result;
      }};
    }
    return {
      async load(month,signal) {
        const body = await request('/calendar',{signal},false,month);
        if (!validData(body,schoolId) || month && body.month !== month) throw failure('unavailable');
        return body;
      },
      preview(input) {
        const expected = JSON.parse(JSON.stringify(input));
        return operation('/calendar/reconciliation-preview',expected,result => uuid(result.id) && result.state === 'PREVIEW' && result.revision === expected.expectedRevision &&
          object(result.input) && Object.keys(result.input).length === Object.keys(expected).length && Object.keys(expected).every(key => result.input[key] === expected[key]) &&
          Array.isArray(result.before) && object(result.impact) && ['gateDays','gateEntries','classSessions'].every(key => integer(result.impact[key])) && Number.isFinite(Date.parse(result.expiresAt)) && typeof result.canCommit === 'boolean');
      },
      commit(proposal) {
        const input = {proposalId:proposal.id,expectedRevision:proposal.revision,confirmed:true};
        return operation('/calendar/reconciliations',input,result => result.status === 'OK' && result.id === input.proposalId && result.revision === input.expectedRevision + 1);
      },
    };
  }
  const format = (value,options) => new Date(`${value}T12:00:00Z`).toLocaleDateString('es-PE',{timeZone:'UTC',...options});
  const short = value => format(value,{day:'numeric',month:'short',year:'numeric'});
  const long = value => format(value,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const hours = value => value ? value.slice(0,5) : '—:—';
  const addDays = (value,offset) => {const result = new Date(`${value}T12:00:00Z`);result.setUTCDate(result.getUTCDate()+offset);return result.toISOString().slice(0,10);};
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${{calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',back:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',history:'<path d="M3 11a9 9 0 1 1 2.5 7M3 4v7h7M12 7v5l3 2"/>'}[name] || ''}</svg>`;
  function mount(options) {
    const {root,doc,schoolId} = options, api = createClient(options.fetcher || window.fetch.bind(window),schoolId);
    const node = id => root.querySelector(`#${id}`);
    let data,month,selected,shiftId,editor,pending,reads,restoreFocus;
    let disposed = false, generation = 0, busy = false;
    const button = (action,label,id,style='secondary',disabled=false) => `<button type="button" class="button ${style}" data-action="${action}"${id ? ` data-id="${escape(id)}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;
    root.innerHTML = `<div class="school-calendar"><div id="cal-notice" class="calendar-notice" role="status" hidden></div><div id="cal-controls" hidden>
      <div class="calendar-actions">${button('history',`${icon('history')}Historial de versiones`,null,'quiet')}${button('configure-date',`${icon('calendar')}Configurar fecha`,null,'primary')}</div>
      <div class="calendar-context"><div><span>Año escolar</span><strong id="cal-year"></strong></div><div id="cal-shifts" class="calendar-shifts" role="group" aria-label="Nivel y turno"></div></div>
      <section id="cal-schedules" class="calendar-schedules" aria-label="Horarios vigentes de ingreso"></section>
      <div class="calendar-body"><section class="calendar-month" aria-labelledby="cal-month-title"><div class="calendar-month-heading"><h2 id="cal-month-title"></h2><div>${button('today','Ir a hoy',null,'quiet')}${button('previous-month',icon('back'),null,'quiet')}${button('next-month',icon('next'),null,'quiet')}</div></div><div id="cal-grid" aria-busy="true"></div><ul class="calendar-legend" aria-label="Leyenda del calendario"><li><span class="calendar-swatch regular"></span>Con clases · día lectivo</li><li><span class="calendar-swatch holiday"></span>Feriado · descanso nacional</li><li><span class="calendar-swatch off"></span>Sin clases · fin de semana o suspensión</li></ul></section><aside id="cal-detail" class="calendar-detail" aria-label="Detalle de la fecha"></aside></div>
      </div><div id="cal-loading" class="calendar-loading" role="status">Cargando horarios y calendario…</div><dialog id="cal-dialog" class="calendar-dialog" aria-labelledby="cal-dialog-title"></dialog></div>`;
    const dialog = node('cal-dialog');
    function notice(text,error=false,recover=false) {
      node('cal-notice').hidden = false;node('cal-notice').setAttribute('role',error ? 'alert' : 'status');
      node('cal-notice').innerHTML = `<p>${escape(text)}</p>${recover ? button('recover','Reintentar la misma operación') : ''}`;
    }
    function clearProtected() {
      data = undefined;pending = undefined;editor = undefined;busy = false;dialog.close();dialog.innerHTML = '';
      node('cal-controls').hidden = true;
      for (const id of ['cal-schedules','cal-grid','cal-detail','cal-shifts','cal-year']) node(id).innerHTML = '';
    }
    function report(error) {
      if (['expired','forbidden'].includes(error.state)) {
        clearProtected();notice(message(error),true);node('cal-notice').innerHTML += '<a class="button primary" href="/login">Ir a inicio de sesión</a>';
        if (options.onAccessFailure) options.onAccessFailure(error.state);
      } else if (editor) {
        node('cal-dialog-error').textContent = message(error);
        node('cal-dialog-recovery').innerHTML = pending ? button('recover','Reintentar la misma operación') : ['conflict','invalid'].includes(error.state) ? button('refresh-preview','Actualizar y revisar el cambio') : '';
      } else {notice(message(error),true);node('cal-notice').innerHTML += button('reload','Volver a intentar');}
    }
    const shift = () => data && data.shifts.find(item => item.id === shiftId);
    const label = id => data.shifts.find(item => item.id === id)?.label || 'Turno no disponible';
    const dayLabel = item => !item ? 'Sin información' : item.isSchoolDay ? 'Con clases' : item.dayType === 'HOLIDAY' ? 'Feriado' : 'Sin clases';
    function milestones(item) {
      return `<dl class="calendar-hours">${[['Apertura','openTime'],['Tardanza desde','lateFrom'],['Cierre','closeTime']].map(([title,key]) => `<div><dt>${title}</dt><dd>${hours(item && item[key])}</dd></div>`).join('')}</dl>`;
    }
    function renderSchedules() {
      node('cal-schedules').innerHTML = `<div class="calendar-section-heading"><h2>Horarios vigentes de ingreso</h2><p>Al ${short(data.schoolDay)}</p></div><div class="calendar-shift-schedules">${data.shifts.map(item => `<section><div class="calendar-section-heading"><h3>${escape(item.label)}</h3>${button('configure-schedule',`${icon('clock')}${item.current ? 'Cambiar horario' : 'Configurar'}`,item.id)}</div>${item.current ? milestones(item.current)+`<p class="calendar-subtle">Vigente desde ${short(item.current.effectiveFrom)}</p>` : '<p class="calendar-unset">Sin horario configurado</p>'}${item.upcoming.map(next => `<p class="calendar-future">Cambio programado desde ${short(next.effectiveFrom)} · ${hours(next.openTime)} / ${hours(next.lateFrom)} / ${hours(next.closeTime)}</p>`).join('')}</section>`).join('')}</div>${!data.shifts.length ? '<p>No hay turnos configurados. Revisa Estructura escolar.</p><button type="button" class="button secondary" data-page="administracion">Ir a Estructura escolar</button>' : ''}`;
    }
    function renderGrid(focusDate) {
      const first = `${data.month}-01`, end = new Date(Date.UTC(Number(data.month.slice(0,4)),Number(data.month.slice(5,7)),0)).toISOString().slice(0,10);
      const offset = (new Date(first).getUTCDay()+6)%7, start = addDays(first,-offset), total = Math.ceil((offset+Number(end.slice(8)))/7)*7;
      node('cal-month-title').textContent = format(first,{month:'long',year:'numeric'});
      const days = shift() ? shift().days : [];
      const target = focusDate || (selected && selected.slice(0,7) === data.month ? selected : first);
      let rows = '';
      for (let index=0;index<total;index++) {
        if(index%7===0) rows += '<tr>';
        const current = addDays(start,index), item=days.find(entry => entry.date===current), inMonth=current.slice(0,7)===data.month;
        const tone = !item ? 'unknown' : item.isSchoolDay ? 'regular' : item.dayType === 'HOLIDAY' ? 'holiday' : 'off';
        rows += inMonth ? `<td><button type="button" data-action="select-date" data-id="${current}" tabindex="${current===target ? 0 : -1}" class="calendar-day ${tone}" aria-pressed="${current===selected}"${current===data.schoolDay ? ' aria-current="date"' : ''} aria-label="${escape(long(current))}. ${dayLabel(item)}.${current < data.schoolDay ? ' Solo consulta.' : ''}${item && item.reason ? ` ${escape(item.reason)}` : ''}"><span class="calendar-day-number">${Number(current.slice(8))}</span>${item && item.reason ? `<span class="calendar-day-reason">${escape(item.reason)}</span>` : ''}<span class="calendar-day-status">${dayLabel(item)}</span></button></td>` : `<td class="calendar-outside" aria-hidden="true">${Number(current.slice(8))}</td>`;
        if(index%7===6) rows += '</tr>';
      }
      node('cal-grid').setAttribute('aria-busy','false');
      node('cal-grid').innerHTML = `<table><caption class="sr-only">${escape(long(first))}. Usa las flechas para recorrer fechas, Inicio y Fin para recorrer la semana, Re Pág y Av Pág para cambiar de mes.</caption><thead><tr>${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(name => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
      if (focusDate) root.querySelector(`[data-action="select-date"][data-id="${focusDate}"]`)?.focus();
    }
    function renderDetail() {
      const current = shift(), item = current && current.days.find(entry => entry.date === selected), isPast = selected < data.schoolDay;
      const atDate = data.schedules.filter(entry => entry.shiftId === shiftId && entry.status === 'ACTIVE' && entry.effectiveFrom <= selected && (!entry.effectiveTo || entry.effectiveTo >= selected)).sort((a,b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
      node('cal-detail').innerHTML = `<div class="calendar-detail-date"><span>${Number(selected.slice(8))}</span><div><h2>${escape(format(selected,{weekday:'long'}))}</h2><p>${escape(format(selected,{month:'long',year:'numeric'}))}</p><small>${escape(current ? current.label : 'Sin turno configurado')}</small></div></div><div class="calendar-tags">${isPast ? '<span>Solo consulta</span>' : selected === data.schoolDay ? '<span>Hoy</span>' : ''}<span>${dayLabel(item)}</span></div>${item && item.reason ? `<p class="calendar-date-reason">${escape(item.reason)}</p>` : ''}${!isPast && current ? button('configure-date','Configurar esta fecha',selected) : ''}<section><h3>${icon('clock')}Horario de ingreso</h3>${item && !item.isSchoolDay ? '<p>No corresponde ingreso en esta fecha.</p>' : milestones(atDate)+(!atDate ? '<p>Horario sin configurar</p>' : '')}</section><section><h3>Próximas fechas sin clases</h3>${current && current.agenda.filter(entry => entry.date > (selected > data.schoolDay ? selected : data.schoolDay)).length ? `<ul class="calendar-agenda">${current.agenda.filter(entry => entry.date > (selected > data.schoolDay ? selected : data.schoolDay)).slice(0,3).map(entry => `<li>${button('agenda-date',`<span>${short(entry.date)}</span><strong>${escape(entry.reason || dayLabel(entry))}</strong>`,entry.date,'quiet')}</li>`).join('')}</ul>` : '<p>No hay próximas fechas especiales disponibles.</p>'}</section>`;
    }
    function renderData() {
      node('cal-controls').hidden = false;node('cal-year').textContent = data.academicYear.name;
      node('cal-shifts').innerHTML = data.shifts.map(item => `<button type="button" data-action="shift" data-id="${item.id}" aria-pressed="${item.id===shiftId}">${escape(item.label)}</button>`).join('');
      const configure = root.querySelector('[data-action="configure-date"]');if(configure) configure.disabled = !data.shifts.length;
      renderSchedules();renderGrid();renderDetail();
      const previous = root.querySelector('[data-action="previous-month"]'), next = root.querySelector('[data-action="next-month"]');
      if(previous) {previous.disabled = data.month <= data.academicYear.startDate.slice(0,7);previous.setAttribute('aria-label','Mes anterior');}
      if(next) {next.disabled = data.month >= data.academicYear.endDate.slice(0,7);next.setAttribute('aria-label','Mes siguiente');}
    }
    async function reload(nextMonth,focusDate) {
      const version = ++generation;reads?.abort();reads = new AbortController();
      node('cal-loading').hidden = false;node('cal-grid').setAttribute('aria-busy','true');
      try {
        const loaded = await api.load(nextMonth || month,reads.signal);
        if(disposed || version!==generation) return false;
        data = loaded;month = loaded.month;shiftId = loaded.shifts.some(item => item.id === shiftId) ? shiftId : loaded.shifts[0]?.id;
        if(!selected || selected.slice(0,7)!==month) selected = loaded.schoolDay.slice(0,7)===month ? loaded.schoolDay : `${month}-01`;
        renderData();if(focusDate) renderGrid(focusDate);return true;
      } catch(error) {
        if(disposed || version!==generation || error.state==='cancelled') return;
        if(!editor) {node('cal-controls').hidden=true;node('cal-grid').innerHTML='';node('cal-schedules').innerHTML='';node('cal-detail').innerHTML='';}
        report(error);return false;
      } finally {if(!disposed && version===generation) node('cal-loading').hidden=true;}
    }
    function showDialog(title,body,actions='') {
      dialog.innerHTML = `<div class="calendar-dialog-top"><div><h2 id="cal-dialog-title">${title}</h2></div>${button('close','Cerrar',null,'quiet',busy || !!pending)}</div><div class="calendar-dialog-body">${body}<p id="cal-dialog-error" class="calendar-error" role="alert"></p><div id="cal-dialog-recovery"></div></div>${actions ? `<footer class="calendar-dialog-actions">${actions}</footer>` : ''}`;
      if(!dialog.open) {restoreFocus=doc.activeElement;dialog.showModal();}
      dialog.querySelector('h2')?.setAttribute('tabindex','-1');dialog.querySelector('h2')?.focus();
    }
    function close() {if(busy || pending) return;dialog.close();editor=undefined;restoreFocus?.focus();}
    const field = (key,title,value,type='text',extra='') => `<label for="cal-field-${key}">${title}<input id="cal-field-${key}" name="${key}" type="${type}" value="${escape(value)}" ${extra}></label>`;
    const selectField = (key,title,items,value) => `<label for="cal-field-${key}">${title}<select id="cal-field-${key}" name="${key}">${items.map(item => `<option value="${escape(item.id)}"${String(item.id)===String(value) ? ' selected' : ''}>${escape(item.label)}</option>`).join('')}</select></label>`;
    const value = (key,fallback='') => node(`cal-field-${key}`)?.value || fallback;
    function summary(input) {
      return `<dl class="calendar-summary"><dt>${input.kind==='DATE' ? 'Fecha' : 'Rige desde'}</dt><dd>${short(input.date || input.effectiveFrom)}</dd><dt>Alcance</dt><dd>${escape(input.scopeType==='SCHOOL' ? 'Todo el colegio' : label(input.shiftId))}</dd>${input.kind==='DATE' ? `<dt>Clases</dt><dd>${input.isSchoolDay ? 'Sí, habrá clases' : 'No habrá clases'}</dd>` : `<dt>Apertura</dt><dd>${hours(input.openTime)}</dd><dt>Tardanza desde</dt><dd>${hours(input.lateFrom)}</dd><dt>Cierre</dt><dd>${hours(input.closeTime)}</dd>`}</dl>`;
    }
    function renderEditor() {
      const {step,input} = editor, isDate=input.kind==='DATE';let body='';
      if(step===1) body = `<h3>${isDate ? 'Elige la fecha' : 'Turno y vigencia'}</h3>${!isDate ? selectField('shiftId','Turno',data.shifts,input.shiftId) : ''}${field(isDate ? 'date' : 'effectiveFrom',isDate ? 'Fecha' : 'Rige desde',input.date || input.effectiveFrom,'date',`min="${data.schoolDay > data.academicYear.startDate ? data.schoolDay : data.academicYear.startDate}" max="${data.academicYear.endDate}" required`)}`;
      if(step===2) body = isDate ? `<h3>Define si habrá clases</h3>${selectField('isSchoolDay','¿Habrá clases?',[{id:'',label:'Selecciona una opción'},{id:'true',label:'Sí, habrá clases'},{id:'false',label:'No habrá clases'}],input.isSchoolDay == null ? '' : input.isSchoolDay)}` : `<h3>Horarios de ingreso</h3><p>Configura apertura, tardanza y cierre de puerta. El aula no configura horarios ni puntualidad.</p><div class="calendar-time-fields">${[['openTime','Apertura'],['lateFrom','Tardanza desde'],['closeTime','Cierre']].map(([key,title]) => field(key,title,input[key] || '','time','required')).join('')}</div>`;
      if(step===3) body = isDate ? `<h3>Selecciona el alcance</h3>${selectField('scopeType','¿A quiénes afecta?',[{id:'SHIFT',label:'Un turno'},{id:'SCHOOL',label:'Todo el colegio'}],input.scopeType)}${selectField('shiftId','Turno',data.shifts,input.shiftId || shiftId)}` : `<h3>Revisa los horarios propuestos</h3>${summary(input)}<p>Los registros anteriores conservan su historial. El nuevo horario no recalcula la asistencia.</p>`;
      if(step===4) {
        const proposal=editor.proposal;
        body=`<h3>Revisa el cambio</h3>${summary(input)}<p>Puerta y aula son controles independientes y no crean registros entre sí.</p><section class="calendar-impact"><h4>Impacto verificado</h4><p>${proposal.impact.gateDays} jornadas de puerta · ${proposal.impact.gateEntries} ingresos · ${proposal.impact.classSessions} sesiones de aula.</p>${!proposal.canCommit ? '<strong>Necesita revisión</strong><p>Ya existen registros de asistencia. No se aplicará el cambio. Escoge otra fecha.</p>' : '<p>La configuración se aplicará únicamente después de tu confirmación.</p>'}</section><label class="calendar-check"><input id="cal-field-confirmed" type="checkbox">Revisé el cambio y su alcance.</label>`;
      }
      showDialog(isDate ? 'Configurar fecha' : 'Configurar horarios',`<p class="calendar-step">Paso ${step} de 4 · ${isDate ? ['Fecha','Clases','Alcance','Revisión'][step-1] : ['Turno y vigencia','Horarios','Revisar','Confirmar'][step-1]}</p>${body}`,
        `${step>1 ? button('previous','Volver',null,'quiet') : button('close','Cancelar',null,'quiet')}${step===4 ? button('commit','Confirmar cambio',null,'primary',!editor.proposal.canCommit) : button('next','Continuar',null,'primary')}`);
    }
    function openEditor(kind,id) {
      if(!data || busy || pending) return;
      if(kind==='DATE' && (id || selected)<data.schoolDay) {showDialog('Esta fecha ya pasó','<p>No se pueden configurar fechas anteriores. Escoge una fecha desde hoy en adelante.</p>',button('close','Entendido',null,'primary'));return;}
      if(!data.shifts.length) {notice('Configura los turnos en Estructura escolar antes de continuar.',true);return;}
      editor={step:1,input:kind==='DATE' ? {kind,date:id || selected,scopeType:'SHIFT',shiftId,isSchoolDay:null,expectedRevision:data.revision} : {kind,shiftId:id || shiftId,effectiveFrom:'',openTime:'',lateFrom:'',closeTime:'',expectedRevision:data.revision}};
      renderEditor();
    }
    function capture() {
      const {input,step}=editor,isDate=input.kind==='DATE';
      if(step===1) {
        const key=isDate ? 'date' : 'effectiveFrom';input[key]=value(key,input[key]);if(!isDate) input.shiftId=value('shiftId',input.shiftId);
        if(!date(input[key])) return 'Elige una fecha válida.';
        if(input[key]<data.schoolDay) return 'Esta fecha ya pasó. Escoge una fecha desde hoy en adelante.';
        if(input[key]<data.academicYear.startDate || input[key]>data.academicYear.endDate) return 'Elige una fecha dentro del año escolar.';
      }
      if(step===2 && isDate) {const chosen=value('isSchoolDay');if(!['true','false'].includes(chosen)) return 'Indica si habrá clases.';input.isSchoolDay=chosen==='true';}
      if(step===2 && !isDate) {
        for(const key of ['openTime','lateFrom','closeTime']) input[key]=value(key,input[key]);
        if(!['openTime','lateFrom','closeTime'].every(key=>time(input[key])) || !(input.openTime<input.lateFrom && input.lateFrom<=input.closeTime)) return 'La apertura debe ser anterior a la tardanza y la tardanza no puede superar el cierre.';
      }
      if(step===3 && isDate) {input.scopeType=value('scopeType',input.scopeType);if(input.scopeType==='SHIFT') input.shiftId=value('shiftId',input.shiftId || shiftId);else delete input.shiftId;}
      if((!isDate || input.scopeType==='SHIFT') && !data.shifts.some(item=>item.id===input.shiftId)) return 'Selecciona un turno configurado.';
    }
    function lock(locked) {
      busy=locked;dialog.setAttribute('aria-busy',String(locked));
      dialog.querySelectorAll('button,input,select').forEach(item=>{item.disabled=locked || !!pending && item.dataset.action!=='recover';});
      if(!locked && editor?.step===4 && !editor.proposal.canCommit) {const commit=dialog.querySelector('[data-action="commit"]');if(commit) commit.disabled=true;}
    }
    async function runPending() {
      if(!pending || busy) return;const running=pending;lock(true);
      try {
        const result=await running.operation.run();if(disposed || pending!==running) return;
        pending=undefined;
        if(running.kind==='preview') {editor.proposal=result;editor.step=4;lock(false);renderEditor();}
        else {busy=false;close();notice('Configuración guardada correctamente. El servidor confirmó el cambio.');await reload();}
      } catch(error) {if(disposed || pending!==running) return;if(!error.ambiguous) pending=undefined;report(error);}
      finally {if(!disposed) lock(false);}
    }
    async function next() {
      if(!editor || busy || pending) return;
      const error=capture();if(error) {node('cal-dialog-error').textContent=error;return;}
      if(editor.step<3) {editor.step++;renderEditor();return;}
      editor.input.expectedRevision=data.revision;
      pending={kind:'preview',operation:api.preview(editor.input)};await runPending();
    }
    async function commit() {
      if(!editor?.proposal || !editor.proposal.canCommit || busy || pending) return;
      if(!node('cal-field-confirmed').checked) {node('cal-dialog-error').textContent='Confirma que revisaste el cambio y su alcance.';return;}
      if(Date.parse(editor.proposal.expiresAt)<=Date.now()) {report(failure('conflict',{code:'PREVIEW_EXPIRED'}));return;}
      pending={kind:'commit',operation:api.commit(editor.proposal)};await runPending();
    }
    function history() {
      if(!data || busy || pending) return;
      showDialog('Historial de versiones',data.history.length ? `<ol class="calendar-history">${data.history.map(item=>`<li><h3>Versión ${item.result.revision}</h3><p>${escape(item.author)} · ${escape(new Date(item.committedAt).toLocaleString('es-PE',{timeZone:'America/Lima'}))}</p>${summary(item.input)}</li>`).join('')}</ol>` : '<p>Sin versiones todavía. La primera versión se crea al confirmar la configuración inicial.</p>',button('close','Cerrar',null,'secondary'));
    }
    async function onClick(event) {
      const target=event.target.closest('[data-action]');if(!target || target.disabled || disposed) return;
      const {action,id}=target.dataset;
      if(action==='close') return close();if(action==='recover') return runPending();
      if(busy || pending) return;
      if(action==='reload') return reload();if(action==='history') return history();
      if(action==='configure-date') return openEditor('DATE',id);if(action==='configure-schedule') return openEditor('SCHEDULE',id);
      if(action==='next') return next();if(action==='commit') return commit();
      if(action==='previous' && editor) {editor.step=Math.max(1,editor.step-1);editor.proposal=undefined;return renderEditor();}
      if(action==='refresh-preview' && editor) {const loaded=await reload();if(!loaded || !data || !editor) return;editor.step=3;renderEditor();return next();}
      if(!data) return;
      if(action==='shift' && data.shifts.some(item=>item.id===id)) {shiftId=id;renderData();}
      if(action==='select-date') {selected=id;renderGrid();renderDetail();}
      if(action==='agenda-date') {selected=id;await reload(id.slice(0,7));}
      if(action==='today') {selected=data.schoolDay;await reload(data.schoolDay.slice(0,7));}
      if(['previous-month','next-month'].includes(action)) {
        const targetMonth=new Date(`${data.month}-01T12:00:00Z`);targetMonth.setUTCMonth(targetMonth.getUTCMonth()+(action==='next-month' ? 1 : -1));
        const nextMonth=targetMonth.toISOString().slice(0,7);if(nextMonth>=data.academicYear.startDate.slice(0,7) && nextMonth<=data.academicYear.endDate.slice(0,7)) await reload(nextMonth);
      }
    }
    function onChange(event) {if(editor?.step===3 && event.target.id==='cal-field-scopeType') {editor.input.scopeType=event.target.value;const control=node('cal-field-shiftId');if(control) control.disabled=event.target.value==='SCHOOL';}}
    async function onKey(event) {
      const target=event.target.closest('[data-action="select-date"]');if(!target || !data || busy) return;
      const current=target.dataset.id,weekday=(new Date(current).getUTCDay()+6)%7;
      let next;const offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday};
      if(Object.hasOwn(offsets,event.key)) next=addDays(current,offsets[event.key]);
      else if(['PageUp','PageDown'].includes(event.key)) {const result=new Date(`${current}T12:00:00Z`),number=result.getUTCDate();result.setUTCDate(1);result.setUTCMonth(result.getUTCMonth()+(event.key==='PageDown' ? 1 : -1));const last=new Date(Date.UTC(result.getUTCFullYear(),result.getUTCMonth()+1,0)).getUTCDate();result.setUTCDate(Math.min(number,last));next=result.toISOString().slice(0,10);}
      if(!next) return;event.preventDefault();
      if(next<data.academicYear.startDate || next>data.academicYear.endDate) return;
      if(next.slice(0,7)!==data.month) await reload(next.slice(0,7),next);else renderGrid(next);
    }
    function onCancel(event) {event.preventDefault();close();}
    root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('keydown',onKey);dialog.addEventListener('cancel',onCancel);
    const ready=reload();
    return {ready,reload:()=>reload(),updateContext(day) {if(data && day>data.schoolDay && !busy && !pending) return reload();},dispose() {disposed=true;++generation;reads?.abort();pending=undefined;dialog.close();root.removeEventListener('click',onClick);root.removeEventListener('change',onChange);root.removeEventListener('keydown',onKey);dialog.removeEventListener('cancel',onCancel);root.innerHTML='';}};
  }
  return {createClient,mount};
})();
