/* Attendance roster consultation (ST-06 revision 02) connected to authenticated school APIs. */
var SchoolRoster = (function () {
  'use strict';

  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const failure = (state, extra) => Object.assign(new Error(state), { state }, extra || {});

  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${{
    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    record: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
  }[name] || ''}</svg>`;

  function createClient(fetcher, schoolId) {
    async function getJson(path, params, signal) {
      const query = new URLSearchParams({ schoolId });
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          if (v !== undefined && v !== null && v !== '') query.set(k, String(v));
        }
      }
      let response;
      try {
        response = await fetcher(`${path}?${query}`, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal,
        });
      } catch (error) {
        throw failure(error && error.name === 'AbortError' ? 'cancelled' : 'offline');
      }
      if (response.status === 401) throw failure('expired');
      if (response.status === 403) throw failure('forbidden');
      let body;
      try {
        body = await response.json();
      } catch {
        throw failure('unavailable');
      }
      if (!response.ok) {
        throw failure(response.status === 404 ? 'not_found' : 'unavailable', {
          message: object(body) && object(body.error) ? body.error.message : '',
        });
      }
      return body;
    }

    return {
      loadCatalogs(signal) {
        return Promise.all([
          getJson('/api/v1/academic-years', { limit: 100 }, signal),
          getJson('/api/v1/structure', { kind: 'LEVEL', limit: 100 }, signal),
          getJson('/api/v1/structure', { kind: 'GRADE', limit: 100 }, signal),
          getJson('/api/v1/structure', { kind: 'SHIFT', limit: 100 }, signal),
          getJson('/api/v1/structure', { kind: 'SECTION', limit: 100 }, signal),
        ]).then(([years, levels, grades, shifts, sections]) => ({
          years: Array.isArray(years && years.items) ? years.items : [],
          levels: Array.isArray(levels && levels.items) ? levels.items : [],
          grades: Array.isArray(grades && grades.items) ? grades.items : [],
          shifts: Array.isArray(shifts && shifts.items) ? shifts.items : [],
          sections: Array.isArray(sections && sections.items) ? sections.items : [],
        }));
      },
      loadRoster(filters, signal) {
        return getJson('/api/v1/roster', { ...filters, limit: 50 }, signal);
      },
    };
  }

  function mount(options) {
    const { root, schoolId, day, initialYearId, onAccessFailure, onOpenStudent, onOpenImport } = options;
    const api = createClient(options.fetcher || window.fetch.bind(window), schoolId);
    const node = id => root.querySelector(`#${id}`);

    let disposed = false;
    let blocked = false;
    let generation = 0;
    let controller = null;
    let catalogs = { years: [], levels: [], grades: [], shifts: [], sections: [] };
    let items = [];
    let nextCursor = null;
    let totalCount = 0;
    let currentYear = null;

    root.innerHTML = `<div class="school-roster">
      <div class="roster-actions">
        <button class="button button-primary" type="button" id="openImport">${icon('upload')}Importar padrón</button>
      </div>
      <div id="rosterBanner" class="roster-banner" role="status" hidden></div>
      <section class="roster-board" aria-labelledby="rosterHeading">
        <header class="roster-heading">
          <h2 id="rosterHeading">Estudiantes por sección</h2>
          <span id="rosterCount" class="roster-count" aria-live="polite"></span>
        </header>
        <form id="rosterFilters" class="roster-filters" role="search" aria-label="Filtros del padrón">
          <div class="roster-filter-grid">
            <label class="form-field">Año lectivo<select id="rosterYear" name="academicYearId"><option value="">Seleccionar año</option></select></label>
            <label class="form-field">Nivel<select id="rosterLevel" name="levelId"><option value="">Todos</option></select></label>
            <label class="form-field">Grado<select id="rosterGrade" name="gradeId"><option value="">Todos</option></select></label>
            <label class="form-field">Sección<select id="rosterSection" name="sectionId"><option value="">Todas</option></select></label>
            <label class="form-field">Turno<select id="rosterShift" name="shiftId"><option value="">Todos</option></select></label>
          </div>
          <div class="roster-search">
            <label class="search-field" for="rosterQuery">
              ${icon('search')}
              <span class="sr-only">Nombre o código del estudiante</span>
              <input id="rosterQuery" name="q" type="search" placeholder="Buscar por nombre, código o DNI" autocomplete="off" maxlength="100">
            </label>
            <button class="button button-secondary" type="submit">Buscar</button>
          </div>
        </form>
        <table class="roster-table" aria-label="Padrón de estudiantes">
          <thead>
            <tr>
              <th scope="col">Estudiante</th>
              <th scope="col">Código</th>
              <th scope="col">Grado y sección</th>
              <th scope="col">Turno</th>
            </tr>
          </thead>
          <tbody id="rosterBody"></tbody>
        </table>
        <div id="rosterPagination" class="roster-pagination" hidden>
          <button id="rosterLoadMore" class="button button-secondary" type="button">Cargar más</button>
        </div>
      </section>
      <dialog class="roster-import-dialog" id="importDialog" aria-labelledby="importDialogTitle" aria-describedby="importDialogDescription">
        <form method="dialog">
          <header class="dialog-header">
            <h2 id="importDialogTitle">Importar padrón</h2>
            <p id="importDialogDescription">La carga del archivo del colegio y la revisión por fila se habilitarán al integrar la pantalla de importación (ST-07).</p>
          </header>
          <footer class="dialog-footer">
            <button class="button button-primary" type="submit" autofocus>Entendido</button>
          </footer>
        </form>
      </dialog>
    </div>`;

    const yearSelect = node('rosterYear');
    const levelSelect = node('rosterLevel');
    const gradeSelect = node('rosterGrade');
    const sectionSelect = node('rosterSection');
    const shiftSelect = node('rosterShift');
    const queryInput = node('rosterQuery');
    const bodyEl = node('rosterBody');
    const countEl = node('rosterCount');
    const bannerEl = node('rosterBanner');
    const paginationEl = node('rosterPagination');
    const loadMoreBtn = node('rosterLoadMore');
    const importBtn = node('openImport');
    const importDialog = node('importDialog');

    function activeFilters() {
      return {
        academicYearId: yearSelect.value || undefined,
        levelId: levelSelect.value || undefined,
        gradeId: gradeSelect.value || undefined,
        sectionId: sectionSelect.value || undefined,
        shiftId: shiftSelect.value || undefined,
        q: queryInput.value.trim() || undefined,
      };
    }

    function hasNarrowFilters() {
      const f = activeFilters();
      return Boolean(f.levelId || f.gradeId || f.sectionId || f.shiftId || f.q);
    }

    function renderMessageRow(title, description, retryable) {
      paginationEl.hidden = true;
      bodyEl.innerHTML = `<tr><td colspan="4"><div class="roster-empty" role="status">
        <span class="roster-empty-icon">${icon('record')}</span>
        <h3>${escape(title)}</h3>
        <p>${escape(description)}</p>
        ${retryable ? '<div class="roster-empty-actions"><button class="button button-secondary" type="button" data-action="retry">Volver a intentar</button></div>' : ''}
      </div></td></tr>`;
    }

    function updateClosedYearUi(year) {
      currentYear = year || null;
      const isClosed = Boolean(currentYear && currentYear.status === 'CLOSED');
      importBtn.disabled = blocked || isClosed;
      if (isClosed) {
        bannerEl.textContent = `Año cerrado (${currentYear.name}): el padrón de este año está disponible en modo de solo consulta histórica.`;
        bannerEl.hidden = false;
      } else {
        bannerEl.hidden = true;
        bannerEl.textContent = '';
      }
    }

    function populateDependentSelects() {
      const selectedYearId = yearSelect.value;
      const selectedLevelId = levelSelect.value;
      const prevGrade = gradeSelect.value;
      const prevShift = shiftSelect.value;
      const prevSection = sectionSelect.value;

      const grades = catalogs.grades.filter(g => !selectedLevelId || g.levelId === selectedLevelId);
      gradeSelect.innerHTML = '<option value="">Todos</option>' + grades.map(g => `<option value="${escape(g.id)}">${escape(g.name)}</option>`).join('');
      gradeSelect.value = grades.some(g => g.id === prevGrade) ? prevGrade : '';

      const shifts = catalogs.shifts.filter(s => !selectedLevelId || s.levelId === selectedLevelId);
      shiftSelect.innerHTML = '<option value="">Todos</option>' + shifts.map(s => `<option value="${escape(s.id)}">${escape(s.name)}</option>`).join('');
      shiftSelect.value = shifts.some(s => s.id === prevShift) ? prevShift : '';

      const activeGradeId = gradeSelect.value;
      const activeShiftId = shiftSelect.value;
      const gradeSet = new Set(grades.map(g => g.id));
      const sections = catalogs.sections.filter(sec => {
        if (selectedYearId && sec.academicYearId !== selectedYearId) return false;
        if (selectedLevelId && !gradeSet.has(sec.gradeId)) return false;
        if (activeGradeId && sec.gradeId !== activeGradeId) return false;
        if (activeShiftId && sec.shiftId !== activeShiftId) return false;
        return true;
      });
      sectionSelect.innerHTML = '<option value="">Todas</option>' + sections.map(s => `<option value="${escape(s.id)}">${escape(s.name)}</option>`).join('');
      sectionSelect.value = sections.some(s => s.id === prevSection) ? prevSection : '';
    }

    function populateAllCatalogs() {
      const prevYear = yearSelect.value;
      yearSelect.innerHTML = '<option value="">Seleccionar año</option>' + catalogs.years.map(y =>
        `<option value="${escape(y.id)}">${escape(y.name)}${y.status === 'CLOSED' ? ' (Cerrado)' : ''}</option>`
      ).join('');
      if (prevYear && catalogs.years.some(y => y.id === prevYear)) {
        yearSelect.value = prevYear;
      } else if (catalogs.years.length > 0) {
        const openYears = catalogs.years.filter(y => y.status === 'OPEN' || y.status === 'ACTIVE');
        const preferred = catalogs.years.find(y => y.id === initialYearId)
          || openYears.find(y => day && y.startDate <= day && y.endDate >= day)
          || openYears[0]
          || catalogs.years[0];
        yearSelect.value = preferred.id;
      }

      const prevLevel = levelSelect.value;
      levelSelect.innerHTML = '<option value="">Todos</option>' + catalogs.levels.map(l => `<option value="${escape(l.id)}">${escape(l.name)}</option>`).join('');
      levelSelect.value = catalogs.levels.some(l => l.id === prevLevel) ? prevLevel : '';

      populateDependentSelects();
    }

    function renderRows() {
      countEl.textContent = totalCount > 0 ? `${totalCount} ${totalCount === 1 ? 'estudiante' : 'estudiantes'}` : '';
      if (!items.length) {
        if (hasNarrowFilters()) {
          renderMessageRow('No hay coincidencias', 'Cambia el nombre, el código o los filtros de búsqueda.', false);
        } else if (currentYear && currentYear.status === 'CLOSED') {
          renderMessageRow('Año cerrado sin registros', 'No se registraron estudiantes en el padrón de este año lectivo.', false);
        } else {
          renderMessageRow('Aún no hay un padrón importado', 'Importa el archivo del colegio para consultar a los estudiantes de cada sección.', false);
        }
        return;
      }

      bodyEl.innerHTML = items.map(item => {
        const name = `${item.familyNames}, ${item.givenNames}`.trim();
        const groupLabel = `${item.gradeName} · ${item.sectionName}`;
        const inactiveNote = item.studentStatus === 'INACTIVE' ? '<span class="roster-student-meta">Desactivado (histórico)</span>' : '';
        return `<tr class="roster-data-row" data-student-code="${escape(item.studentCode)}" data-student-id="${escape(item.studentId)}">
          <td>
            <button class="roster-student-btn" type="button" data-open-student="${escape(item.studentCode)}">
              <span>${escape(name)}</span>
              ${inactiveNote}
            </button>
          </td>
          <td class="roster-code">${escape(item.studentCode)}</td>
          <td>${escape(groupLabel)}</td>
          <td><span class="roster-shift-pill">${escape(item.shiftName)}</span></td>
        </tr>`;
      }).join('');

      paginationEl.hidden = !nextCursor;
      loadMoreBtn.disabled = false;
    }

    function handleFailure(error) {
      if (disposed || error.state === 'cancelled') return;
      if (error.state === 'expired' || error.state === 'forbidden') {
        blocked = true;
        importBtn.disabled = true;
        if (onAccessFailure) onAccessFailure(error.state);
        return;
      }
      if (error.state === 'offline') {
        renderMessageRow('Sin conexión', 'Restablece la conexión para consultar el padrón.', true);
        return;
      }
      renderMessageRow('No se pudo consultar el padrón', 'Vuelve a realizar la búsqueda en unos momentos.', true);
    }

    async function fetchRoster(append = false) {
      if (disposed || blocked) return;
      const version = ++generation;
      if (controller) controller.abort();
      controller = new AbortController();

      if (!append) {
        items = [];
        nextCursor = null;
        totalCount = 0;
        countEl.textContent = '';
        renderMessageRow('Cargando el padrón', 'Espera mientras se consultan los estudiantes.', false);
      } else {
        loadMoreBtn.disabled = true;
      }

      try {
        const filters = activeFilters();
        if (append && nextCursor) filters.cursor = nextCursor;
        const page = await api.loadRoster(filters, controller.signal);
        if (disposed || blocked || version !== generation) return;
        updateClosedYearUi(page.academicYear);
        totalCount = Number(page.totalCount || 0);
        nextCursor = page.nextCursor || null;
        items = append ? items.concat(page.items || []) : (page.items || []);
        renderRows();
      } catch (error) {
        if (version !== generation) return;
        handleFailure(error);
      }
    }

    async function loadAll() {
      if (disposed || blocked) return;
      const version = ++generation;
      if (controller) controller.abort();
      controller = new AbortController();
      renderMessageRow('Cargando el padrón', 'Espera mientras se consultan los catálogos y el padrón del colegio.', false);

      try {
        catalogs = await api.loadCatalogs(controller.signal);
        if (disposed || blocked || version !== generation) return;
        populateAllCatalogs();
        const selectedYear = catalogs.years.find(y => y.id === yearSelect.value) || null;
        updateClosedYearUi(selectedYear);
        await fetchRoster(false);
      } catch (error) {
        if (version !== generation) return;
        handleFailure(error);
      }
    }

    yearSelect.addEventListener('change', () => {
      populateDependentSelects();
      const selectedYear = catalogs.years.find(y => y.id === yearSelect.value) || null;
      updateClosedYearUi(selectedYear);
      fetchRoster(false);
    });
    levelSelect.addEventListener('change', () => {
      populateDependentSelects();
      fetchRoster(false);
    });
    gradeSelect.addEventListener('change', () => {
      populateDependentSelects();
      fetchRoster(false);
    });
    shiftSelect.addEventListener('change', () => {
      populateDependentSelects();
      fetchRoster(false);
    });
    sectionSelect.addEventListener('change', () => fetchRoster(false));

    node('rosterFilters').addEventListener('submit', event => {
      event.preventDefault();
      fetchRoster(false);
    });

    importBtn.addEventListener('click', () => {
      if (importBtn.disabled) return;
      if (onOpenImport) {
        onOpenImport(yearSelect.value || '');
      } else if (typeof importDialog.showModal === 'function') {
        importDialog.showModal();
      }
    });

    loadMoreBtn.addEventListener('click', () => {
      if (nextCursor) fetchRoster(true);
    });

    bodyEl.addEventListener('click', event => {
      const retry = event.target.closest('[data-action="retry"]');
      if (retry) {
        if (!catalogs.years.length) loadAll();
        else fetchRoster(false);
        return;
      }
      const openBtn = event.target.closest('[data-open-student]');
      const row = event.target.closest('[data-student-code]');
      const code = openBtn ? openBtn.dataset.openStudent : (row ? row.dataset.studentCode : '');
      if (code && onOpenStudent) onOpenStudent(code, row?.dataset.studentId || '');
    });

    loadAll();

    return {
      reload: () => loadAll(),
      dispose() {
        disposed = true;
        ++generation;
        if (controller) controller.abort();
        if (importDialog && importDialog.open) importDialog.close();
        root.innerHTML = '';
      },
    };
  }

  return { createClient, mount };
})();
