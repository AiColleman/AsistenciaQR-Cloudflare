    /* =========================================================================
       1. CONFIGURACIÓN, FERIADOS OFICIALES DE PERÚ 2026 Y DATOS FICTICIOS
       ========================================================================= */
    const TODAY_ISO = '2026-11-25';

    const MONTHS = [
      { year: 2026, month: 6,  name: 'Julio',      label: 'julio de 2026',      short: 'Jul' },
      { year: 2026, month: 7,  name: 'Agosto',     label: 'agosto de 2026',     short: 'Ago' },
      { year: 2026, month: 8,  name: 'Septiembre', label: 'septiembre de 2026', short: 'Sep' },
      { year: 2026, month: 9,  name: 'Octubre',    label: 'octubre de 2026',    short: 'Oct' },
      { year: 2026, month: 10, name: 'Noviembre',  label: 'noviembre de 2026',  short: 'Nov' },
      { year: 2026, month: 11, name: 'Diciembre',  label: 'diciembre de 2026',  short: 'Dic' }
    ];

    const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const WEEKDAYS_LONG  = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const MONTH_NAMES    = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

    // Feriados del calendario de ejemplo (julio a diciembre) + jornada docente 2 nov
    const HOLIDAYS_2026 = {
      '2026-07-23': {
        short: 'Día Fuerza Aérea',
        full: 'Feriado · Día de la Fuerza Aérea del Perú',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-07-28': {
        short: 'Fiestas Patrias',
        full: 'Feriado · Fiestas Patrias (Independencia del Perú)',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-07-29': {
        short: 'Fiestas Patrias',
        full: 'Feriado · Fiestas Patrias (Gran Parada Militar)',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-08-06': {
        short: 'Batalla de Junín',
        full: 'Feriado · Batalla de Junín',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-08-30': {
        short: 'Santa Rosa',
        full: 'Feriado · Santa Rosa de Lima',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-10-08': {
        short: 'Combate de Angamos',
        full: 'Feriado · Combate Naval de Angamos',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-11-01': {
        short: 'Todos los Santos',
        full: 'Feriado · Día de Todos los Santos',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-11-02': {
        short: 'Jornada docente',
        full: 'Día sin clases · Jornada docente institucional',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-12-08': {
        short: 'Inmaculada',
        full: 'Feriado · Inmaculada Concepción',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-12-09': {
        short: 'Batalla de Ayacucho',
        full: 'Feriado · Batalla de Ayacucho',
        desc: 'Día sin clases en el calendario de ejemplo.'
      },
      '2026-12-25': {
        short: 'Navidad',
        full: 'Feriado · Navidad',
        desc: 'Día sin clases en el calendario de ejemplo.'
      }
    };

    const STUDENTS = {
      lucia: {
        id: 'lucia',
        name: 'Lucía',
        fullName: 'Lucía',
        section: '2.º B · Primaria',
        milestones: [
          { iso: '2026-11-17', label: '17 nov · Último día en 2.º A' },
          { iso: '2026-11-12', label: '12 nov · Corrección en Puerta · Presente en Aula' },
          { iso: '2026-10-21', label: '21 oct · Justificación aprobada por colegio' },
          { iso: '2026-10-08', label: '8 oct · Feriado Combate de Angamos' }
        ],
        records: {}
      },
      mateo: {
        id: 'mateo',
        name: 'Mateo',
        fullName: 'Mateo',
        section: '5.º A · Primaria',
        milestones: [
          { iso: '2026-11-23', label: '23 nov · Lista en curso' },
          { iso: '2026-11-10', label: '10 nov · Justificación aprobada por colegio' },
          { iso: '2026-10-15', label: '15 oct · Corrección en Puerta' },
          { iso: '2026-07-28', label: '28 jul · Feriado Fiestas Patrias' }
        ],
        records: {}
      }
    };

    function pad(n) { return String(n).padStart(2, '0'); }
    function toISO(y, m, d) { return `${y}-${pad(m + 1)}-${pad(d)}`; }
    function parseISO(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      return new Date(y, m - 1, d);
    }

    function populateData() {
      ['lucia', 'mateo'].forEach((sid) => {
        const st = STUDENTS[sid];
        MONTHS.forEach(({ year, month }) => {
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          for (let d = 1; d <= daysInMonth; d++) {
            const iso = toISO(year, month, d);
            const dt = new Date(year, month, d);
            const dow = dt.getDay();
            const hol = HOLIDAYS_2026[iso] || null;
            const isLuciaHist = sid === 'lucia' && iso <= '2026-11-17';
            const section = isLuciaHist ? '2.º A · Primaria' : st.section;

            if (hol || dow === 0 || dow === 6) {
              st.records[iso] = {
                section,
                historical: isLuciaHist,
                holiday: hol,
                puerta: { status: 'sin_clases', label: 'Día sin clases', time: null, shortTime: null },
                aula:   { status: 'sin_clases', label: 'Día sin clases', time: null, shortTime: null },
                audit: null,
                note: hol ? hol.desc : 'Fin de semana sin actividades escolares.'
              };
              continue;
            }

            if (iso > TODAY_ISO) {
              st.records[iso] = {
                section: st.section,
                historical: false,
                holiday: null,
                puerta: { status: 'sin_datos', label: 'Sin datos', time: null, shortTime: null },
                aula:   { status: 'sin_datos', label: 'Sin datos', time: null, shortTime: null },
                audit: null,
                note: 'Fecha aún no transcurrida. Los registros aparecerán al iniciar la jornada.'
              };
              continue;
            }

            const seed = (month + 1) * 31 + d + (sid === 'mateo' ? 9 : 0);
            const pMin = sid === 'lucia' ? 35 + (seed % 11) : 31 + (seed % 14);
            const aMin = 2 + (seed % 8);
            const isLate = pMin >= 45;

            st.records[iso] = {
              section,
              historical: isLuciaHist,
              holiday: null,
              puerta: {
                status: isLate ? 'tardanza' : 'ok',
                label: isLate ? 'Ingreso con tardanza' : 'Ingreso registrado',
                time: `7:${pad(pMin)} a. m.`,
                shortTime: `7:${pad(pMin)}`
              },
              aula: {
                status: 'ok',
                label: 'Presente',
                time: `8:${pad(aMin)} a. m.`,
                shortTime: `8:${pad(aMin)}`
              },
              audit: null,
              note: isLuciaHist
                ? 'Asistencia registrada en la sección histórica 2.º A · Primaria.'
                : 'Jornada regular con controles independientes validados en Puerta y Aula.'
            };
          }
        });
      });

      /* === DATOS EXACTOS OBLIGATORIOS PARA LUCÍA === */
      // Miércoles 25 de noviembre de 2026 (HOY)
      STUDENTS.lucia.records['2026-11-25'] = {
        section: '2.º B · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:42 a. m.', shortTime: '7:42' },
        aula:   { status: 'pendiente', label: 'Lista en curso', time: null, shortTime: null },
        audit: null,
        note: 'Lucía ingresó puntualmente por portería. La docente de 2.º B está cerrando la lista del salón.'
      };

      // Martes 24 de noviembre (segunda lista en curso para destacar el filtro)
      STUDENTS.lucia.records['2026-11-24'] = {
        section: '2.º B · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:39 a. m.', shortTime: '7:39' },
        aula:   { status: 'pendiente', label: 'Lista en curso', time: null, shortTime: null },
        audit: null,
        note: 'Ingreso en puerta confirmado. El registro de aula aún figura en curso por validación docente.'
      };

      // Martes 17 de noviembre de 2026 (Sección histórica 2.º A · Primaria)
      STUDENTS.lucia.records['2026-11-17'] = {
        section: '2.º A · Primaria',
        historical: true,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:42 a. m.', shortTime: '7:42' },
        aula:   { status: 'ok', label: 'Presente', time: '8:07 a. m.', shortTime: '8:07' },
        audit: null,
        note: 'Cambio de sección el 18 de noviembre. Lucía pasó de 2.º A a 2.º B.'
      };

      // Jueves 12 de noviembre de 2026 (Corrección en Puerta · Presente en Aula)
      STUDENTS.lucia.records['2026-11-12'] = {
        section: '2.º A · Primaria',
        historical: true,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:44 a. m.', shortTime: '7:44' },
        aula:   { status: 'ok', label: 'Presente', time: '8:05 a. m.', shortTime: '8:05' },
        audit: { title: 'Registro corregido por el colegio' },
        note: 'Corrección aplicada en portería; asistencia completa en Aula.'
      };

      // Miércoles 21 de octubre de 2026 (Justificación aprobada por colegio)
      STUDENTS.lucia.records['2026-10-21'] = {
        section: '2.º A · Primaria',
        historical: true,
        holiday: null,
        puerta: { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null },
        aula:   { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null },
        audit: { title: 'Justificación registrada por el colegio' },
        note: 'No se registró ingreso en Puerta ni presencia en Aula. Justificación aprobada.'
      };

      // Martes 15 de septiembre (un día no registrado adicional)
      STUDENTS.lucia.records['2026-09-15'] = {
        section: '2.º A · Primaria',
        historical: true,
        holiday: null,
        puerta: { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null },
        aula:   { status: 'ok', label: 'Presente', time: '8:06 a. m.', shortTime: '8:06' },
        audit: null,
        note: 'No se registró lectura en puerta, pero la docente confirmó presencia en aula.'
      };

      /* === DATOS EXACTOS PARA MATEO === */
      // Miércoles 25 de noviembre de 2026 (HOY)
      STUDENTS.mateo.records['2026-11-25'] = {
        section: '5.º A · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:35 a. m.', shortTime: '7:35' },
        aula:   { status: 'ok', label: 'Presente', time: '8:02 a. m.', shortTime: '8:02' },
        audit: null,
        note: 'Mateo llegó con puntualidad por portería y su asistencia en 5.º A ya fue confirmada.'
      };

      // Lunes 23 de noviembre (Lista en curso)
      STUDENTS.mateo.records['2026-11-23'] = {
        section: '5.º A · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:39 a. m.', shortTime: '7:39' },
        aula:   { status: 'pendiente', label: 'Lista en curso', time: null, shortTime: null },
        audit: null,
        note: 'Ingreso en puerta registrado. El docente de 5.º A mantiene la lista en curso por práctica de laboratorio.'
      };

      // Martes 17 de noviembre
      STUDENTS.mateo.records['2026-11-17'] = {
        section: '5.º A · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:36 a. m.', shortTime: '7:36' },
        aula:   { status: 'ok', label: 'Presente', time: '8:04 a. m.', shortTime: '8:04' },
        audit: null,
        note: 'Asistencia regular validada en Puerta y Aula.'
      };

      // Martes 10 de noviembre (Justificación aprobada)
      STUDENTS.mateo.records['2026-11-10'] = {
        section: '5.º A · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null },
        aula:   { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null },
        audit: { title: 'Justificación registrada por el colegio' },
        note: 'Ausencia justificada en ambos controles.'
      };

      // Jueves 15 de octubre (Corrección en Puerta)
      STUDENTS.mateo.records['2026-10-15'] = {
        section: '5.º A · Primaria',
        historical: false,
        holiday: null,
        puerta: { status: 'ok', label: 'Ingreso registrado', time: '7:41 a. m.', shortTime: '7:41' },
        aula:   { status: 'ok', label: 'Presente', time: '8:03 a. m.', shortTime: '8:03' },
        audit: { title: 'Registro corregido por el colegio' },
        note: 'Ingreso verificado por personal de portería y confirmado en salón.'
      };
    }

    /* =========================================================================
       2. ESTADO CENTRAL Y UTILIDADES
       ========================================================================= */
    const state = {
      view: 'hoy',                // 'hoy' | 'calendario' | 'historial' | 'datos'
      studentId: 'lucia',         // 'lucia' | 'mateo'
      monthIdx: 4,                // Índice 4 = Noviembre de 2026
      selectedISO: TODAY_ISO,     // Fecha seleccionada en Calendario e Historial
      hoyWeekISO: TODAY_ISO,      // Fecha activa en el tablero vivo de Hoy (semana 23–29 nov)
      controlMode: 'ambos',       // 'ambos' | 'puerta' | 'aula'
      pendingOnly: false,         // Sincronizado entre Calendario e Historial
      legendHighlight: null,      // Clave de leyenda resaltada en Calendario
      histFilter: 'todos'         // 'todos' | 'pendientes' | 'justificados' | 'feriados' | 'no_registrado'
    };

    const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const getStudent = () => STUDENTS[state.studentId];
    const getRecord = (iso) => getStudent().records[iso];
    const showPuerta = () => state.controlMode === 'ambos' || state.controlMode === 'puerta';
    const showAula   = () => state.controlMode === 'ambos' || state.controlMode === 'aula';

    function getMonthRecords(monthIdx) {
      const mObj = MONTHS[monthIdx];
      return Object.entries(getStudent().records).filter(([iso]) => {
        const dt = parseISO(iso);
        return dt.getFullYear() === mObj.year && dt.getMonth() === mObj.month;
      });
    }

    function countPendingInMonth(monthIdx) {
      if (!showAula()) return 0;
      return getMonthRecords(monthIdx).filter(([, rec]) => rec.aula.status === 'pendiente').length;
    }

    function getHolidaysInMonth(monthIdx) {
      const mObj = MONTHS[monthIdx];
      return Object.entries(HOLIDAYS_2026)
        .filter(([iso]) => {
          const dt = parseISO(iso);
          return dt.getFullYear() === mObj.year && dt.getMonth() === mObj.month;
        })
        .sort((a, b) => a[0].localeCompare(b[0]));
    }

    const SVG_ICONS = {
      puerta: `<svg viewBox="0 0 24 24"><path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/><polyline points="8 17 13 12 8 7"/><line x1="3" y1="12" x2="13" y2="12"/></svg>`,
      aula: `<svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
      clock: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
      missing: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      noclass: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="8" y1="13" x2="16" y2="13"/></svg>`,
      nodata: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>`
    };

    function visualMeta(channel, status) {
      if (status === 'ok') {
        return channel === 'puerta'
          ? { sig: 'sig-puerta-ok', sym: '↳', bg: 'var(--puerta-bg)', fg: 'var(--puerta)', dot: '#1B7A54', tone: 'tone-puerta', icon: SVG_ICONS.puerta }
          : { sig: 'sig-aula-ok',   sym: '✓', bg: 'var(--aula-bg)',   fg: 'var(--aula)',   dot: '#245B9E', tone: 'tone-aula',   icon: SVG_ICONS.aula };
      }
      if (status === 'tardanza') {
        return { sig: 'sig-puerta-late', sym: '◷', bg: 'var(--amber-bg)', fg: 'var(--amber)', dot: '#E08212', tone: 'tone-pending', icon: SVG_ICONS.clock };
      }
      if (status === 'pendiente') {
        return { sig: 'sig-pending', sym: '◌', bg: 'var(--amber-bg)', fg: 'var(--amber)', dot: '#E08212', tone: 'tone-pending', icon: SVG_ICONS.clock };
      }
      if (status === 'no_registrado') {
        return { sig: 'sig-missing', sym: '✕', bg: 'var(--crimson-bg)', fg: 'var(--crimson)', dot: '#B4233C', tone: 'tone-missing', icon: SVG_ICONS.missing };
      }
      if (status === 'sin_clases') {
        return { sig: 'sig-noclass', sym: '—', bg: 'var(--noclass-bg)', fg: 'var(--noclass)', dot: '#BDB0B4', tone: 'tone-neutral', icon: SVG_ICONS.noclass };
      }
      return { sig: 'sig-nodata', sym: '·', bg: '#F7F2F4', fg: '#928086', dot: '#D9CBD0', tone: 'tone-neutral', icon: SVG_ICONS.nodata };
    }

    function matchesFilter(iso, rec, filterKey) {
      if (!filterKey || filterKey === 'todos') return true;
      if (filterKey === 'pendientes') return showAula() && rec.aula.status === 'pendiente';
      if (filterKey === 'justificados') return Boolean(rec.audit);
      if (filterKey === 'feriados') return Boolean(rec.holiday);
      if (filterKey === 'puerta_ok') return showPuerta() && (rec.puerta.status === 'ok' || rec.puerta.status === 'tardanza');
      if (filterKey === 'aula_ok') return showAula() && rec.aula.status === 'ok';
      if (filterKey === 'no_registrado') {
        return (showPuerta() && rec.puerta.status === 'no_registrado') || (showAula() && rec.aula.status === 'no_registrado');
      }
      if (filterKey === 'sin_clases') return rec.puerta.status === 'sin_clases' && !rec.holiday;
      return true;
    }

    function formatLongDate(iso) {
      const dt = parseISO(iso);
      return `${WEEKDAYS_LONG[dt.getDay()]} ${dt.getDate()} de ${MONTH_NAMES[dt.getMonth()]} de ${dt.getFullYear()}`;
    }

    /* =========================================================================
       3. RENDER: CABECERA COMPARTIDA
       ========================================================================= */
    function renderTopbar() {
      const st = getStudent();
      const titles = {
        hoy: `Hoy de ${st.name}`,
        calendario: `Calendario de ${st.name}`,
        historial: `Historial de ${st.name}`,
        datos: 'Mis datos'
      };
      document.getElementById('pageTitle').textContent = titles[state.view];
      const profileOpen = state.view === 'datos';
      document.querySelector('.topbar-meta').hidden = profileOpen;
      document.querySelector('.student-switcher').hidden = profileOpen;
      document.getElementById('studentSectionPill').textContent = st.section;
      document.getElementById('headerDatePill').textContent = 'Miércoles 25 de noviembre de 2026';

      const modeLabels = {
        ambos: 'Puerta y Aula activos',
        puerta: 'Control del colegio: Solo Puerta',
        aula: 'Control del colegio: Solo Aula'
      };
      document.getElementById('modeStatusPill').textContent = modeLabels[state.controlMode];

      document.querySelectorAll('.student-btn').forEach((btn) => {
        const active = btn.dataset.student === state.studentId;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      const pendingNov = countPendingInMonth(4);
      const badge = document.getElementById('navPendingBadge');
      badge.textContent = pendingNov;
      badge.style.display = pendingNov > 0 ? 'inline-block' : 'none';
    }

    /* =========================================================================
       4. RENDER: VISTA «HOY» (TABLERO VIVO + TIRA SEMANAL + ÚLTIMOS REGISTROS)
       ========================================================================= */
    function renderHoyView() {
      const iso = state.hoyWeekISO;
      const rec = getRecord(iso);
      const isActualToday = iso === TODAY_ISO;
      const st = getStudent();

      const cards = [];

      if (showPuerta()) {
        const pm = visualMeta('puerta', rec.puerta.status);
        const headline = rec.puerta.time
          ? `Ingresó a las ${rec.puerta.time}`
          : rec.puerta.label;
        const desc = rec.puerta.status === 'ok'
          ? 'Marcación validada en portería principal al ingreso escolar.'
          : rec.puerta.status === 'tardanza'
            ? 'Ingreso registrado después de la hora de tolerancia (7:45 a. m.).'
            : rec.puerta.status === 'sin_clases'
              ? 'Día sin actividades lectivas.'
              : rec.puerta.status === 'sin_datos'
                ? 'Esta jornada todavía no ha iniciado.'
                : 'No se registró ingreso en portería.';

        cards.push(`
          <article class="journey-card ${pm.tone}">
            <div class="journey-top">
              <div class="journey-channel">
                <div class="journey-icon" style="background:${pm.bg};color:${pm.fg};">${pm.icon}</div>
                <div>
                  <span class="journey-question">¿${st.name} ya llegó?</span>
                  <span class="journey-label">Control de Puerta</span>
                </div>
              </div>
              <span class="journey-pill" style="background:${pm.bg};color:${pm.fg};">${rec.puerta.label}</span>
            </div>
            <h3 class="journey-main-value">${headline}</h3>
            <p class="journey-desc">${desc}</p>
          </article>
        `);
      }

      if (showAula()) {
        const am = visualMeta('aula', rec.aula.status);
        const headline = rec.aula.status === 'ok'
          ? `Presente · ${rec.aula.time}`
          : rec.aula.label;
        const desc = rec.aula.status === 'pendiente'
          ? `La docente de ${rec.section.split(' · ')[0]} está cerrando la lista del salón.`
          : rec.aula.status === 'ok'
            ? `Asistencia confirmada en la lista oficial del salón ${rec.section}.`
            : rec.aula.status === 'sin_clases'
              ? 'No corresponde pase de lista de aula.'
              : rec.aula.status === 'sin_datos'
                ? 'La lista de aula se abrirá al iniciar la jornada.'
                : 'No se registró presencia en la lista de aula.';

        const pillExtra = rec.aula.status === 'pendiente'
          ? `<span class="pulse-dot"></span>`
          : '';

        cards.push(`
          <article class="journey-card ${am.tone}">
            <div class="journey-top">
              <div class="journey-channel">
                <div class="journey-icon" style="background:${am.bg};color:${am.fg};">${am.icon}</div>
                <div>
                  <span class="journey-question">¿Ya pasaron lista?</span>
                  <span class="journey-label">Control de Aula</span>
                </div>
              </div>
              <span class="journey-pill" style="background:${am.bg};color:${am.fg};">${pillExtra}${rec.aula.status === 'pendiente' ? 'En curso' : rec.aula.label}</span>
            </div>
            <h3 class="journey-main-value">${headline}</h3>
            <p class="journey-desc">${desc}</p>
          </article>
        `);
      }

      document.getElementById('hoyJourneyBoard').innerHTML = `
        <div class="hoy-board-head">
          <div class="hoy-board-title">
            <h2>${isActualToday ? 'Estado de la jornada' : 'Resumen del día seleccionado'}</h2>
            <span class="hoy-date-tag">${formatLongDate(iso)}</span>
            ${!isActualToday ? `<button class="hoy-return-btn" id="returnTodayWeekBtn">Volver a hoy (25 nov)</button>` : ''}
          </div>
          <div class="sync-seal">
            <span class="sync-dot"></span>
            Consulta de ejemplo · 8:05 a. m.
          </div>
        </div>
        <div class="journey-grid ${cards.length === 1 ? 'single-col' : ''}">
          ${cards.join('')}
        </div>
      `;

      // Tira táctil de la semana: Lunes 23 a Domingo 29 de noviembre 2026
      const weekISOs = [
        '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'
      ];

      document.getElementById('weekStripPills').innerHTML = weekISOs.map((wIso, idx) => {
        const wRec = getRecord(wIso);
        const dayNum = parseISO(wIso).getDate();
        const isActive = wIso === state.hoyWeekISO;
        const isNoClass = wRec.puerta.status === 'sin_clases';
        const isToday = wIso === TODAY_ISO;

        const dots = [];
        if (!isNoClass && wRec.puerta.status !== 'sin_datos') {
          if (showPuerta()) dots.push(`<span class="wp-dot" style="background:${visualMeta('puerta', wRec.puerta.status).dot};" title="Puerta"></span>`);
          if (showAula())   dots.push(`<span class="wp-dot" style="background:${visualMeta('aula', wRec.aula.status).dot};" title="Aula"></span>`);
        } else if (isNoClass) {
          dots.push(`<span class="wp-dot" style="background:#C9BBC0;width:14px;height:4px;border-radius:3px;"></span>`);
        } else {
          dots.push(`<span class="wp-dot" style="background:#DFD2D6;"></span>`);
        }

        return `
          <button class="week-pill ${isActive ? 'is-active' : ''} ${isNoClass ? 'is-noclass' : ''}" data-week-iso="${wIso}">
            <span class="wp-day">${WEEKDAYS_SHORT[idx]}</span>
            <span class="wp-num">${dayNum}</span>
            <span class="wp-dots">${dots.join('')}</span>
            ${isToday ? '<span class="wp-tag">Hoy</span>' : ''}
          </button>
        `;
      }).join('');

      // Últimos registros (llevan directo a Calendario con su ficha abierta)
      const recent = Object.entries(st.records)
        .filter(([rIso, r]) => rIso <= TODAY_ISO && r.puerta.status !== 'sin_clases')
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 6);

      document.getElementById('recentRecordsList').innerHTML = recent.map(([rIso, r]) => {
        const dt = parseISO(rIso);
        const label = `${WEEKDAYS_SHORT[(dt.getDay() + 6) % 7]} ${dt.getDate()} ${MONTH_NAMES[dt.getMonth()].slice(0, 3)} ${dt.getFullYear()}`;
        const pm = visualMeta('puerta', r.puerta.status);
        const am = visualMeta('aula', r.aula.status);
        const auditBadge = r.audit ? `<span class="badge-justif">✦ Justif.</span>` : '';

        const pCol = showPuerta()
          ? `<span class="status-chip" style="background:${pm.bg};color:${pm.fg};">${pm.sym} Puerta: ${r.puerta.time || r.puerta.label}</span>`
          : `<span style="font-size:12px;color:var(--ink-muted);">—</span>`;

        const aCol = showAula()
          ? `<span class="status-chip" style="background:${am.bg};color:${am.fg};">${am.sym} Aula: ${r.aula.label}${r.aula.time ? ' · ' + r.aula.time : ''}</span>`
          : `<span style="font-size:12px;color:var(--ink-muted);">—</span>`;

        return `
          <button class="record-row" data-recent-iso="${rIso}">
            <div class="rec-date">
              <strong>${label}</strong>
              <span>${r.historical ? 'Histórico · ' : ''}${r.section} ${auditBadge}</span>
            </div>
            <div>${pCol}</div>
            <div>${aCol}</div>
            <span class="rec-arrow" style="color:var(--burgundy-active);font-weight:700;">Ver ficha →</span>
          </button>
        `;
      }).join('');
    }

    /* =========================================================================
       5. RENDER: CALENDARIO PROTAGONISTA (USADO EN CALENDARIO E HISTORIAL)
       ========================================================================= */
    function buildCalendarHTML(contextKey) {
      const mObj = MONTHS[state.monthIdx];
      const firstDay = new Date(mObj.year, mObj.month, 1);
      const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
      const daysInMonth = new Date(mObj.year, mObj.month + 1, 0).getDate();
      const prevMonthDays = new Date(mObj.year, mObj.month, 0).getDate();
      const pendingCount = countPendingInMonth(state.monthIdx);
      const monthHolidays = getHolidaysInMonth(state.monthIdx);

      // Filtro de resaltado activo
      let activeFilter = null;
      if (state.legendHighlight) {
        activeFilter = state.legendHighlight;
      } else if (contextKey === 'historial' && state.histFilter !== 'todos') {
        activeFilter = state.histFilter;
      } else if (state.pendingOnly && showAula()) {
        activeFilter = 'pendientes';
      }

      let cellsHTML = '';

      // Días previos del mes anterior
      for (let i = startOffset - 1; i >= 0; i--) {
        cellsHTML += `<div class="cal-cell is-outside"><span class="day-num">${prevMonthDays - i}</span></div>`;
      }

      // Días del mes actual
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = toISO(mObj.year, mObj.month, d);
        const rec = getRecord(iso);
        const isSelected = iso === state.selectedISO;
        const isToday = iso === TODAY_ISO;
        const isHoliday = Boolean(rec.holiday);
        const isNoClass = rec.puerta.status === 'sin_clases';
        const isNoData = rec.puerta.status === 'sin_datos';
        const isPending = showAula() && rec.aula.status === 'pendiente';
        const match = matchesFilter(iso, rec, activeFilter);

        const cls = ['cal-cell'];
        if (isSelected) cls.push('is-selected');
        if (isToday) cls.push('is-today');
        if (isHoliday) cls.push('is-holiday');
        else if (isNoClass) cls.push('is-noclass');
        else if (isNoData) cls.push('is-nodata');

        if (activeFilter) {
          if (!match) {
            cls.push('is-dimmed');
          } else if (activeFilter === 'pendientes' && isPending) {
            cls.push('is-pending-hl');
          } else if (state.legendHighlight) {
            cls.push('is-legend-hl');
          }
        }

        // Insignias esquina superior derecha
        const badges = [];
        if (isHoliday) {
          badges.push(`<span class="badge-holiday-star" title="${rec.holiday.full}">★</span>`);
        }
        if (rec.audit) {
          badges.push(`<span class="badge-justif" title="${rec.audit.title}">✦ Justif.</span>`);
        }
        if (rec.historical && !isNoClass && !isNoData && !rec.audit) {
          badges.push(`<span class="badge-hist" title="Sección histórica 2.º A">2.º A</span>`);
        }

        // Contenido inferior de la casilla
        let bodyHTML = '';
        if (isHoliday) {
          bodyHTML = `<div class="cell-holiday-name">${rec.holiday.short}</div>`;
        } else if (isNoClass) {
          bodyHTML = `<div class="cal-signals"><div class="sig-noclass">Sin clases</div></div>`;
        } else if (isNoData) {
          bodyHTML = `<div class="cal-signals"><div class="sig-nodata">Sin datos</div></div>`;
        } else {
          const sigs = [];
          if (showPuerta()) {
            const pm = visualMeta('puerta', rec.puerta.status);
            const pTxt = rec.puerta.shortTime || rec.puerta.label;
            sigs.push(`<div class="sig-pill ${pm.sig}"><span class="sig-channel">P</span><span class="sig-sym">${pm.sym}</span><span class="sig-txt">${pTxt}</span></div>`);
          }
          if (showAula()) {
            const am = visualMeta('aula', rec.aula.status);
            const aTxt = rec.aula.status === 'ok'
              ? 'Presente'
              : rec.aula.status === 'pendiente'
                ? 'En curso'
                : 'No reg.';
            sigs.push(`<div class="sig-pill ${am.sig}"><span class="sig-channel">A</span><span class="sig-sym">${am.sym}</span><span class="sig-txt">${aTxt}</span></div>`);
          }
          bodyHTML = `<div class="cal-signals">${sigs.join('')}</div>`;
        }

        const dayDescription = [
          formatLongDate(iso),
          isHoliday ? rec.holiday.full : isNoClass ? 'Día sin clases' : isNoData ? 'Sin datos' : null,
          !isHoliday && !isNoClass && !isNoData && showPuerta()
            ? ['Puerta', rec.puerta.label, rec.puerta.time].filter(Boolean).join(' · ') : null,
          !isHoliday && !isNoClass && !isNoData && showAula()
            ? ['Aula', rec.aula.label, rec.aula.time].filter(Boolean).join(' · ') : null,
        ].filter(Boolean).join('. ');
        cellsHTML += `
          <button type="button" aria-label="${dayDescription}" class="${cls.join(' ')}" data-iso="${iso}" data-cal-ctx="${contextKey}" aria-pressed="${isSelected}">
            <div class="cal-cell-top">
              <span class="day-num-wrap">
                <span class="day-num">${d}</span>
              </span>
              <span class="cell-badges">${badges.join('')}</span>
            </div>
            ${bodyHTML}
          </button>
        `;
      }

      // Celdas de relleno al final de la última semana
      const tail = (7 - ((startOffset + daysInMonth) % 7)) % 7;
      for (let t = 1; t <= tail; t++) {
        cellsHTML += `<div class="cal-cell is-outside"><span class="day-num">${t}</span></div>`;
      }

      // Franja «Feriados del mes»
      const holidayContent = monthHolidays.length
        ? `<div class="holiday-chips">
            ${monthHolidays.map(([hIso, h]) => {
              const dNum = parseISO(hIso).getDate();
              const isSel = hIso === state.selectedISO ? 'is-selected' : '';
              return `<button class="holiday-chip ${isSel}" data-holiday-iso="${hIso}">★ ${dNum} ${mObj.short.toLowerCase()} · ${h.short}</button>`;
            }).join('')}
          </div>`
        : `<span class="holiday-empty">Sin feriados de ejemplo en ${mObj.name.toLowerCase()} de 2026</span>`;

      // Leyenda interactiva según control habilitado
      const legendItems = [];
      if (showPuerta()) {
        legendItems.push({ key: 'puerta_ok', bg: 'var(--puerta-bg)', fg: 'var(--puerta)', sym: '↳', label: 'Puerta' });
      }
      if (showAula()) {
        legendItems.push({ key: 'aula_ok', bg: 'var(--aula-bg)', fg: 'var(--aula)', sym: '✓', label: 'Aula' });
        legendItems.push({ key: 'pendientes', bg: 'var(--amber-bg)', fg: 'var(--amber)', sym: '◌', label: 'Lista en curso' });
      }
      legendItems.push({ key: 'no_registrado', bg: 'var(--crimson-bg)', fg: 'var(--crimson)', sym: '✕', label: 'No registrado' });
      legendItems.push({ key: 'feriados', bg: 'var(--holiday-bg-2)', fg: 'var(--holiday)', sym: '★', label: 'Feriado' });
      legendItems.push({ key: 'justificados', bg: 'var(--violet-bg)', fg: 'var(--violet)', sym: '✦', label: 'Justificación' });
      legendItems.push({ key: 'sin_clases', bg: 'var(--noclass-bg)', fg: 'var(--noclass)', sym: '—', label: 'Sin clases' });

      const pendingBtn = showAula() ? `
        <button class="pending-chip ${state.pendingOnly ? 'active' : ''}" data-action="toggle-pending" title="Resalta días con lista en curso y sincroniza el filtro con Historial">
          <span class="pulse-dot"></span>
          Listas pendientes (${pendingCount})
        </button>
      ` : '';

      return `
        <div class="cal-header">
          <div class="cal-nav-group">
            <div class="cal-arrows">
              <button class="arrow-btn" data-action="prev-month" ${state.monthIdx === 0 ? 'disabled' : ''} aria-label="Mes anterior">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button class="arrow-btn" data-action="next-month" ${state.monthIdx === MONTHS.length - 1 ? 'disabled' : ''} aria-label="Mes siguiente">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
            <h2 class="cal-month-title">${mObj.label}</h2>
          </div>

          <div class="cal-header-actions">
            ${pendingBtn}
          </div>
        </div>

        <div class="holiday-ribbon">
          <span class="holiday-ribbon-label">★ Feriados del mes</span>
          ${holidayContent}
        </div>

        <div class="cal-weekdays">
          ${WEEKDAYS_SHORT.map((w) => `<span>${w}</span>`).join('')}
        </div>

        <div class="cal-days">${cellsHTML}</div>

        <div class="cal-legend" aria-label="Leyenda interactiva">
          ${legendItems.map((it) => `
            <button class="legend-btn ${state.legendHighlight === it.key ? 'active' : ''}" data-legend="${it.key}">
              <span class="legend-swatch" style="background:${it.bg};color:${it.fg};">${it.sym}</span>
              ${it.label}
            </button>
          `).join('')}
        </div>
      `;
    }

    /* =========================================================================
       6. RENDER: FICHA DEL DÍA CONECTADA (CABECERA DURAZNO #F7D9C6)
       ========================================================================= */
    function buildDayCardHTML(iso) {
      const rec = getRecord(iso);
      const dt = parseISO(iso);
      const dayNum = dt.getDate();
      const weekday = WEEKDAYS_LONG[dt.getDay()];
      const monthYear = `${MONTH_NAMES[dt.getMonth()]} de ${dt.getFullYear()}`;

      const rows = [];

      if (showPuerta()) {
        const pm = visualMeta('puerta', rec.puerta.status);
        const hint = rec.puerta.status === 'ok'
          ? 'Ingreso validado en portería escolar'
          : rec.puerta.status === 'tardanza'
            ? 'Ingreso posterior a la tolerancia (7:45 a. m.)'
            : rec.puerta.status === 'sin_clases'
              ? 'No corresponde control de ingreso'
              : rec.puerta.status === 'sin_datos'
                ? 'Jornada aún no iniciada'
                : 'Sin marcación registrada en puerta';

        rows.push(`
          <div class="control-row reveal">
            <div class="control-row-left">
              <div class="control-row-icon" style="background:${pm.bg};color:${pm.fg};">${pm.icon}</div>
              <div class="control-row-text">
                <small>Puerta</small>
                <strong>${rec.puerta.label}</strong>
                <span>${hint}</span>
              </div>
            </div>
            <span class="time-badge ${rec.puerta.time ? '' : 'is-muted'}">${rec.puerta.time || 'Sin hora'}</span>
          </div>
        `);
      }

      if (showAula()) {
        const am = visualMeta('aula', rec.aula.status);
        const hint = rec.aula.status === 'ok'
          ? `Asistencia confirmada en ${rec.section}`
          : rec.aula.status === 'pendiente'
            ? 'La docente está cerrando la lista del salón'
            : rec.aula.status === 'sin_clases'
              ? 'No corresponde pase de lista'
              : rec.aula.status === 'sin_datos'
                ? 'Jornada aún no iniciada'
                : 'Sin presencia registrada en aula';
        const badgeCls = rec.aula.time ? '' : (rec.aula.status === 'pendiente' ? 'is-pending' : 'is-muted');
        const badgeTxt = rec.aula.time || (rec.aula.status === 'pendiente' ? 'En curso' : 'Sin hora');

        rows.push(`
          <div class="control-row reveal">
            <div class="control-row-left">
              <div class="control-row-icon" style="background:${am.bg};color:${am.fg};">${am.icon}</div>
              <div class="control-row-text">
                <small>Aula</small>
                <strong>${rec.aula.label}</strong>
                <span>${hint}</span>
              </div>
            </div>
            <span class="time-badge ${badgeCls}">${badgeTxt}</span>
          </div>
        `);
      }

      const holidayBlock = rec.holiday
        ? `
          <div class="day-holiday-banner">
            <span style="font-size:15px;line-height:1.1;">★</span>
            <div>
              <strong>${rec.holiday.full}</strong>
              <span>${rec.holiday.desc}</span>
            </div>
          </div>
        `
        : '';

      const auditBlock = rec.audit
        ? `<p class="family-note"><strong>${rec.audit.title}</strong></p>`
        : '';
      const showDayNote = !rec.holiday && (
        ['sin_clases', 'sin_datos'].includes(rec.puerta.status) || (showPuerta() && showAula())
      );

      return `
        <div class="day-card-header">
          <div class="day-header-top">
            <span class="day-weekday">${weekday}</span>
            <span class="day-section-badge ${rec.historical ? 'is-historical' : ''}">
              ${rec.historical ? 'Sección histórica · ' : ''}${rec.section}
            </span>
          </div>
          <div class="day-hero">
            <div class="day-big-num" data-day-target>${dayNum}</div>
            <div class="day-hero-info">
              <span class="day-hero-month">${monthYear}</span>
              <span class="day-hero-student">${getStudent().fullName}</span>
            </div>
          </div>
          ${holidayBlock}
        </div>

        <div class="day-card-body">
          ${rows.join('')}
          ${auditBlock}
          ${showDayNote ? `<div class="day-note-box">${rec.note}</div>` : ''}
        </div>
      `;
    }

    /* =========================================================================
       7. RENDER: CONTROLES DEL EXPLORADOR TEMPORAL «HISTORIAL»
       ========================================================================= */
    function renderHistoryExplorer() {
      // Tira de meses con micro-indicadores visuales (feriados, pendientes, justificaciones)
      document.getElementById('histMonthStrip').innerHTML = MONTHS.map((mObj, idx) => {
        const recs = getMonthRecords(idx);
        const hols = getHolidaysInMonth(idx).length;
        const pend = countPendingInMonth(idx);
        const just = recs.filter(([, r]) => Boolean(r.audit)).length;
        const active = idx === state.monthIdx ? 'active' : '';

        const micros = [];
        if (hols) micros.push(`<span class="micro-dot" style="background:var(--holiday-bg-2);color:var(--holiday);" title="${hols} feriado(s)">★ ${hols}</span>`);
        if (pend) micros.push(`<span class="micro-dot" style="background:var(--amber-bg);color:var(--amber);" title="${pend} lista(s) pendiente(s)">◌ ${pend}</span>`);
        if (just) micros.push(`<span class="micro-dot" style="background:var(--violet-bg);color:var(--violet);" title="${just} justificación/corrección">✦ ${just}</span>`);
        if (!micros.length) micros.push(`<span style="font-size:10px;opacity:0.65;">Regular</span>`);

        return `
          <button class="month-tab ${active}" data-month-idx="${idx}">
            <strong>${mObj.short} 2026</strong>
            <span class="month-micro">${micros.join('')}</span>
          </button>
        `;
      }).join('');

      // Filtro de pendientes visible solo si Aula está habilitada
      document.getElementById('histPendingFilterBtn').style.display = showAula() ? 'inline-flex' : 'none';

      document.querySelectorAll('#histFilterBar .filter-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.hfilter === state.histFilter);
      });

      // Banda de Hitos y correcciones registradas del estudiante activo
      const st = getStudent();
      document.getElementById('histMilestonesBar').innerHTML = `
        <span class="filter-label">Hitos y correcciones de ${st.name}:</span>
        ${st.milestones.map((ms) => `<button class="milestone-chip" data-milestone-iso="${ms.iso}">✦ ${ms.label}</button>`).join('')}
      `;
    }

    /* =========================================================================
       8. ANIMACIÓN CONECTADA (~400 ms) Y ONDA TÁCTIL
       ========================================================================= */
    function animateDayFlight(src, targetEl, dayNumber) {
      if (!src || !targetEl || prefersReducedMotion() || !Element.prototype.animate) return;
      const dst = targetEl.getBoundingClientRect();
      if (!src.width || !dst.width) return;

      targetEl.classList.add('is-flying');

      const flyer = document.createElement('div');
      flyer.className = 'flying-day-num';
      flyer.textContent = dayNumber;
      const startX = src.left + src.width / 2 - 12;
      const startY = src.top;
      flyer.style.left = `${startX}px`;
      flyer.style.top = `${startY}px`;
      flyer.style.fontSize = '18px';
      document.body.appendChild(flyer);

      const dx = dst.left - startX;
      const dy = dst.top - startY;

      const anim = flyer.animate([
        { transform: 'translate(0px, 0px) scale(1)', fontSize: '18px', opacity: 0.95 },
        { transform: `translate(${dx * 0.52}px, ${dy * 0.42 - 22}px) scale(1.12)`, fontSize: '44px', opacity: 1, offset: 0.54 },
        { transform: `translate(${dx}px, ${dy}px) scale(1)`, fontSize: '66px', opacity: 1 }
      ], {
        duration: 400,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards'
      });

      anim.onfinish = () => {
        targetEl.classList.remove('is-flying');
        flyer.remove();
      };
    }

    function renderAll(flight = null) {
      renderTopbar();
      renderHoyView();

      document.getElementById('calMainHost').innerHTML = buildCalendarHTML('calendario');
      document.getElementById('calDayCardHost').innerHTML = buildDayCardHTML(state.selectedISO);

      renderHistoryExplorer();
      document.getElementById('histCalHost').innerHTML = buildCalendarHTML('historial');
      document.getElementById('histDayCardHost').innerHTML = buildDayCardHTML(state.selectedISO);

      if (flight?.origin) {
        const hostId = state.view === 'calendario'
          ? 'calDayCardHost'
          : state.view === 'historial'
            ? 'histDayCardHost'
            : null;
        if (hostId) {
          const targetEl = document.querySelector(`#${hostId} [data-day-target]`);
          animateDayFlight(flight.origin, targetEl, flight.dayNum);
        }
      }
    }

    function switchView(viewName) {
      state.view = viewName;
      document.querySelectorAll('.nav-item').forEach((btn) => {
        const active = btn.dataset.view === viewName;
        btn.classList.toggle('active', active);
        if (active) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      document.querySelectorAll('.view-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `view-${viewName}`);
      });
      closeMobileMenu();
      renderAll();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }

    function selectMonth(index) {
      state.monthIdx = index;
      const month = MONTHS[index];
      const selectedMonth = parseISO(state.selectedISO).getMonth();
      if (selectedMonth !== month.month) {
        const records = getMonthRecords(index);
        const latest = records.filter(([iso, entry]) => iso <= TODAY_ISO && entry.puerta.status !== 'sin_clases').at(-1);
        state.selectedISO = latest?.[0] ?? toISO(month.year, month.month, 1);
      }
      state.legendHighlight = null;
    }

    function selectDate(iso, sourceEl = null, clickEvent = null) {
      const dt = parseISO(iso);
      const mIdx = MONTHS.findIndex((m) => m.year === dt.getFullYear() && m.month === dt.getMonth());
      if (mIdx !== -1) state.monthIdx = mIdx;
      state.selectedISO = iso;

      const origin = sourceEl?.getBoundingClientRect();
      renderAll(origin ? { origin, dayNum: dt.getDate() } : null);
      if (clickEvent && window.innerWidth <= 1140) {
        const hostId = state.view === 'historial' ? 'histDayCardHost' : 'calDayCardHost';
        document.getElementById(hostId).scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'nearest',
        });
      }
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => toast.classList.remove('show'), 2500);
    }

    /* =========================================================================
       10. MANEJADORES DE EVENTOS
       ========================================================================= */
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');

    function closeMobileMenu() {
      sidebar.classList.remove('open');
      backdrop.classList.remove('open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    mobileMenuBtn.addEventListener('click', () => {
      const open = sidebar.classList.toggle('open');
      backdrop.classList.toggle('open', open);
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
    });

    backdrop.addEventListener('click', closeMobileMenu);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !sidebar.classList.contains('open')) return;
      closeMobileMenu();
      mobileMenuBtn.focus();
    });

    // Opciones de la barra lateral
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Conmutador de Control activo del colegio
    document.querySelectorAll('.control-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.controlMode = btn.dataset.mode;
        if (!showAula()) {
          state.pendingOnly = false;
          if (state.histFilter === 'pendientes') state.histFilter = 'todos';
        }
        state.legendHighlight = null;
        document.querySelectorAll('.control-btn').forEach((control) => {
          control.classList.toggle('active', control === btn);
          control.setAttribute('aria-pressed', String(control === btn));
        });
        renderAll();
        showToast(`Control escolar: ${btn.textContent.trim()}`);
      });
    });

    // Selector de hijos Lucía / Mateo (conserva fecha y mes)
    document.querySelectorAll('.student-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.studentId = btn.dataset.student;
        renderAll();
        showToast(`Mostrando información de ${getStudent().name}`);
      });
    });

    // Delegación global de clics
    document.addEventListener('click', (e) => {
      // 1. Volver a hoy dentro del tablero semanal de Hoy
      if (e.target.closest('#returnTodayWeekBtn')) {
        state.hoyWeekISO = TODAY_ISO;
        renderHoyView();
        return;
      }

      // 2. Pastilla de la tira semanal en Hoy
      const weekBtn = e.target.closest('.week-pill[data-week-iso]');
      if (weekBtn) {
        state.hoyWeekISO = weekBtn.dataset.weekIso;
        renderHoyView();
        return;
      }

      // 3. Botones de salto directo entre vistas
      const gotoBtn = e.target.closest('[data-goto-view]');
      if (gotoBtn) {
        switchView(gotoBtn.dataset.gotoView);
        return;
      }

      // 4. Fila de Últimos registros en Hoy -> abre fecha en Calendario con ficha
      const recentRow = e.target.closest('.record-row[data-recent-iso]');
      if (recentRow) {
        const iso = recentRow.dataset.recentIso;
        const dt = parseISO(iso);
        const mIdx = MONTHS.findIndex((m) => m.year === dt.getFullYear() && m.month === dt.getMonth());
        if (mIdx !== -1) state.monthIdx = mIdx;
        state.selectedISO = iso;
        switchView('calendario');
        if (window.innerWidth <= 1140) {
          setTimeout(() => {
            const card = document.getElementById('calDayCardHost');
            if (card) card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
          }, 120);
        }
        return;
      }

      // 5. Celda del calendario (Calendario o Historial)
      const cell = e.target.closest('.cal-cell[data-iso]');
      if (cell) {
        const numEl = cell.querySelector('.day-num');
        selectDate(cell.dataset.iso, numEl, e);
        return;
      }

      // 6. Chip de feriado del mes
      const holChip = e.target.closest('.holiday-chip[data-holiday-iso]');
      if (holChip) {
        selectDate(holChip.dataset.holidayIso, holChip, e);
        return;
      }

      // 7. Controles de cabecera del calendario
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const act = actionBtn.dataset.action;
        if (act === 'prev-month' && state.monthIdx > 0) {
          selectMonth(state.monthIdx - 1);
          renderAll();
        } else if (act === 'next-month' && state.monthIdx < MONTHS.length - 1) {
          selectMonth(state.monthIdx + 1);
          renderAll();
        } else if (act === 'toggle-pending') {
          state.pendingOnly = !state.pendingOnly;
          state.histFilter = state.pendingOnly ? 'pendientes' : 'todos';
          state.legendHighlight = null;
          renderAll();
        }
        return;
      }

      // 8. Leyenda interactiva
      const legendBtn = e.target.closest('.legend-btn[data-legend]');
      if (legendBtn) {
        const key = legendBtn.dataset.legend;
        state.legendHighlight = state.legendHighlight === key ? null : key;
        renderAll();
        return;
      }

      // 9. Tira de meses en Historial
      const monthTab = e.target.closest('.month-tab[data-month-idx]');
      if (monthTab) {
        selectMonth(Number(monthTab.dataset.monthIdx));
        renderAll();
        return;
      }

      // 10. Filtros rápidos de Historial
      const filterBtn = e.target.closest('#histFilterBar .filter-pill');
      if (filterBtn) {
        state.histFilter = filterBtn.dataset.hfilter;
        state.pendingOnly = state.histFilter === 'pendientes';
        state.legendHighlight = null;
        renderAll();
        return;
      }

      // 11. Hitos y correcciones en Historial
      const msChip = e.target.closest('.milestone-chip[data-milestone-iso]');
      if (msChip) {
        state.histFilter = 'todos';
        state.pendingOnly = false;
        state.legendHighlight = null;
        selectDate(msChip.dataset.milestoneIso, msChip, e);
        return;
      }

      // 12. Saltar a la jornada de un hijo desde Mis datos
      const jumpSt = e.target.closest('[data-jump-student]');
      if (jumpSt) {
        state.studentId = jumpSt.dataset.jumpStudent;
        state.hoyWeekISO = TODAY_ISO;
        switchView('hoy');
      }
    });

    // Tooltip enriquecido en escritorio al pasar por una casilla del calendario
    const tooltip = document.getElementById('calTooltip');
    document.addEventListener('mouseover', (e) => {
      const cell = e.target.closest('.cal-cell[data-iso]');
      if (!cell || window.innerWidth <= 900) {
        tooltip.classList.remove('visible');
        return;
      }
      const iso = cell.dataset.iso;
      const rec = getRecord(iso);
      const dt = parseISO(iso);
      const title = `${WEEKDAYS_LONG[dt.getDay()]} ${dt.getDate()} de ${MONTH_NAMES[dt.getMonth()]}`;

      const lines = [`<strong>${title}</strong>`];
      if (rec.holiday) {
        lines.push(`★ ${rec.holiday.full}`);
      } else if (rec.puerta.status === 'sin_clases') {
        lines.push('Día sin clases');
      } else if (rec.puerta.status === 'sin_datos') {
        lines.push('Sin datos (fecha futura)');
      } else {
        if (showPuerta()) lines.push(`Puerta: ${rec.puerta.label}${rec.puerta.time ? ' (' + rec.puerta.time + ')' : ''}`);
        if (showAula())   lines.push(`Aula: ${rec.aula.label}${rec.aula.time ? ' (' + rec.aula.time + ')' : ''}`);
      }
      if (rec.historical && rec.puerta.status !== 'sin_clases') {
        lines.push(`Sección ese día: ${rec.section}`);
      }
      if (rec.audit) {
        lines.push(`✦ ${rec.audit.title}`);
      }

      tooltip.innerHTML = lines.join('<br/>');
      const rect = cell.getBoundingClientRect();
      const left = Math.min(window.innerWidth - 280, Math.max(12, rect.left + rect.width / 2 - 125));
      const top = Math.max(12, rect.top - tooltip.offsetHeight - 10);
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      tooltip.classList.add('visible');
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('.cal-cell[data-iso]')) {
        tooltip.classList.remove('visible');
      }
    });

    // Resaltado suave al pasar el cursor por la leyenda (escritorio)
    document.addEventListener('mouseenter', (e) => {
      const btn = e.target.closest && e.target.closest('.legend-btn[data-legend]');
      if (!btn || window.innerWidth <= 900) return;
      const key = btn.dataset.legend;
      const card = btn.closest('.calendar-card');
      if (!card) return;
      card.querySelectorAll('.cal-cell[data-iso]').forEach((cell) => {
        const iso = cell.dataset.iso;
        const match = matchesFilter(iso, getRecord(iso), key);
        cell.classList.toggle('is-dimmed', !match);
        cell.classList.toggle('is-legend-hl', match);
      });
    }, true);

    document.addEventListener('mouseleave', (e) => {
      const btn = e.target.closest && e.target.closest('.legend-btn[data-legend]');
      if (!btn || window.innerWidth <= 900) return;
      if (!state.legendHighlight) {
        renderAll();
      }
    }, true);

    const reviewScenarios = new Map([
      ['', { label: 'Hoy' }],
      ['calendario', { label: 'Calendario', view: 'calendario' }],
      ['detalle', { label: 'Detalle del 17 de noviembre', view: 'calendario', date: '2026-11-17' }],
      ['historial', { label: 'Historial', view: 'historial', date: '2026-10-21' }],
      ['hermanos', { label: 'Otro estudiante', student: 'mateo' }],
      ['pendientes', { label: 'Listas pendientes', view: 'calendario', date: '2026-11-24', pending: true }],
      ['corregido', { label: 'Registro corregido', view: 'calendario', date: '2026-11-12' }],
      ['justificado', { label: 'Justificación registrada', view: 'historial', date: '2026-10-21' }],
      ['sin-ingreso', { label: 'Aula con registro y Puerta sin ingreso', view: 'historial', date: '2026-09-15' }],
      ['no-registrado', { label: 'Aula cerrada sin registro', view: 'calendario', date: '2026-11-19' }],
      ['sin-clases', { label: 'Día sin clases', view: 'calendario', date: '2026-11-02' }],
      ['perfil', { label: 'Mis datos', view: 'datos' }],
      ['matricula-futura', { label: 'Matrícula futura', message: 'Los registros estarán disponibles cuando empiece la matrícula.' }],
      ['vacio', { label: 'Sin registros', message: 'Todavía no hay registros de asistencia para el periodo.' }],
      ['cargando', { label: 'Cargando asistencia', message: 'Estamos consultando los estudiantes vinculados.' }],
      ['error', { label: 'Error de carga', message: 'Intenta nuevamente para consultar la asistencia.', retry: true }],
      ['sin-vinculo', { label: 'Sin estudiantes vinculados', message: 'Contacta a Administración para revisar tu vínculo familiar.' }],
      ['sin-permisos', { label: 'Consulta restringida', message: 'Necesitas un vínculo familiar vigente para consultar asistencia.' }],
    ]);
    const reviewModes = new Map([
      ['solo-puerta', { label: 'Solo Puerta', mode: 'puerta' }],
      ['solo-aula', { label: 'Solo Aula', mode: 'aula' }],
    ]);

    function openReview() {
      const options = new URLSearchParams(location.search);
      const scenario = reviewScenarios.get(options.get('estado')) ?? reviewScenarios.get('');
      state.controlMode = reviewModes.get(options.get('modo'))?.mode ?? 'ambos';
      const reviewLinks = document.getElementById('reviewLinks');
      const viewLinks = Array.from(reviewScenarios, ([key, item]) =>
        `<a href="./index.html${key ? '?estado=' + key : ''}">${item.label}</a>`);
      const modeLinks = Array.from(reviewModes, ([key, item]) => `<a href="./index.html?modo=${key}">${item.label}</a>`);
      reviewLinks.innerHTML = [...viewLinks, ...modeLinks].join('');

      document.querySelectorAll('.control-btn').forEach((button) => {
        const active = button.dataset.mode === state.controlMode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });

      if (scenario.message) {
        document.querySelector('.nav-list').hidden = true;
        document.querySelector('.topbar').hidden = true;
        document.querySelector('.review-controls').hidden = true;
        document.querySelectorAll('.view-panel').forEach((panel) => { panel.hidden = true; });
        const statePanel = document.getElementById('reviewState');
        statePanel.hidden = false;
        statePanel.innerHTML = `<h1>${scenario.label}</h1><p>${scenario.message}</p>${
          scenario.retry ? '<a class="btn-solid" href="./index.html">Reintentar</a>' : ''
        }`;
        return;
      }

      populateData();
      const noRecordDay = STUDENTS.lucia.records['2026-11-19'];
      const missingAula = { status: 'no_registrado', label: 'No registrado', time: null, shortTime: null };
      noRecordDay.aula = missingAula;
      noRecordDay.note = 'La lista de Aula cerró sin registro para esta fecha.';
      state.pendingOnly = Boolean(scenario.pending && showAula());
      state.histFilter = state.pendingOnly ? 'pendientes' : 'todos';
      state.studentId = scenario.student ?? state.studentId;
      if (scenario.date) {
        state.selectedISO = scenario.date;
        const date = parseISO(scenario.date);
        state.monthIdx = MONTHS.findIndex((month) => month.year === date.getFullYear() && month.month === date.getMonth());
      }
      switchView(scenario.view ?? 'hoy');
    }

    openReview();
