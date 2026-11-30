/* ==========================================================================
   zegel-cursos.js — Mis cursos
   - Buscador (nombre, código o docente), periodo y modalidad
   - Tabs En curso / Aprobados
   - Ordenar (favoritos, nombre, avance, promedio, riesgo)
   - Vista tarjetas o lista + paginación
   - Favoritos con estrella y panel lateral de Tareas pendientes
   Datos: zegel-data.js
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, initials, toast } = window.UI;
  const { CURSOS, promedioParcial, enRiesgo, NOTA_APROBATORIA, TAREAS, nombreCurso } = window.ZegelData;

  /* ------------------ Preferencias guardadas en el navegador ------------------ */
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin persistencia */ } };

  let favs = read('zegel_cursos_favoritos', ['DSI-401']);
  const MESES = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  // Estado de la pantalla
  const state = {
    tab: 'curso', periodo: '2026-II', modalidad: '', q: '',
    orden: 'fav',
    vista: read('zegel_cursos_vista', 'cards'),   // 'cards' | 'list'
    page: 1
  };
  // Tamaño de página según la vista
  const pageSize = () => (state.vista === 'cards' ? 4 : 6);

  /* ------------------------------ Filtro + orden ------------------------------ */
  function filtered() {
    const list = CURSOS.filter((c) =>
      c.estado === state.tab &&
      (state.tab === 'aprobado' || c.periodo === state.periodo) &&
      (!state.modalidad || c.modalidad === state.modalidad) &&
      (!state.q || (c.nombre + ' ' + c.cod + ' ' + c.docente).toLowerCase().includes(state.q))
    );
    const prom = (c) => promedioParcial(c) ?? 0;
    const sorters = {
      fav: (a, b) => Number(favs.includes(b.cod)) - Number(favs.includes(a.cod)) || a.nombre.localeCompare(b.nombre),
      nombre: (a, b) => a.nombre.localeCompare(b.nombre),
      avance: (a, b) => b.avance - a.avance,
      promedio: (a, b) => prom(b) - prom(a),
      riesgo: (a, b) => Number(enRiesgo(b)) - Number(enRiesgo(a)) || prom(a) - prom(b)
    };
    return list.sort(sorters[state.orden]);
  }

  /* --------------------------------- Plantillas --------------------------------- */
  const star = (c) => `<span class="fav ${favs.includes(c.cod) ? 'on' : ''}" role="button" tabindex="0" data-fav="${esc(c.cod)}" aria-pressed="${favs.includes(c.cod)}" title="${favs.includes(c.cod) ? 'Quitar de favoritos' : 'Agregar a favoritos'}" aria-label="${favs.includes(c.cod) ? 'Quitar de favoritos' : 'Agregar a favoritos'}">★</span>`;

  /** Tarjeta (vista "cards"). */
  function cardTpl(c, i) {
    const prom = promedioParcial(c), riesgo = enRiesgo(c);
    return `
      <a class="card course-card" href="curso.html?cod=${encodeURIComponent(c.cod)}" aria-label="${esc(c.nombre)}">
        <div class="cover ${i % 2 ? 'alt' : ''}">
          <span class="code">${esc(c.cod)}</span>
          <span style="display:flex;gap:8px;align-items:center;position:relative;z-index:1">
            ${riesgo ? '<span class="badge error">En riesgo</span>' : ''}${star(c)}
          </span>
        </div>
        <div class="body">
          <h5>${esc(c.nombre)}</h5>
          <div class="teacher"><span class="avatar">${esc(initials(c.docente))}</span>${esc(c.docente)}</div>
          <div class="row"><span>${icon('layers')} ${esc(c.modalidad)}</span><span>${c.creditos} créditos</span></div>
          <div>
            <div class="row" style="margin-bottom:6px"><span>Avance</span><strong style="color:var(--text)">${c.avance}%</strong></div>
            <div class="progress"><span style="width:${c.avance}%"></span></div>
          </div>
          <div class="row"><span>${c.estado === 'aprobado' ? 'Nota final' : 'Promedio parcial'}</span><span class="badge ${prom >= NOTA_APROBATORIA ? 'success' : 'error'}">${prom.toFixed(1)}</span></div>
        </div>
      </a>`;
  }

  /** Fila (vista "list"). */
  function rowTpl(c) {
    const prom = promedioParcial(c), riesgo = enRiesgo(c);
    return `
      <a class="card course-row" href="curso.html?cod=${encodeURIComponent(c.cod)}" aria-label="${esc(c.nombre)}">
        <span class="cr-mark"></span>
        <div class="cr-main">
          <small>${esc(c.cod)} · ${esc(c.modalidad)} · ${c.creditos} créditos</small>
          <strong>${esc(c.nombre)}</strong>
          <span class="teacher"><span class="avatar">${esc(initials(c.docente))}</span>${esc(c.docente)}</span>
        </div>
        <div class="cr-progress"><small>Avance ${c.avance}%</small><div class="progress"><span style="width:${c.avance}%"></span></div></div>
        <span class="badge ${prom >= NOTA_APROBATORIA ? 'success' : 'error'}">${prom.toFixed(1)}</span>
        ${riesgo ? '<span class="badge error">En riesgo</span>' : '<span></span>'}
        <span class="cr-star">${star(c)}</span>
      </a>`;
  }

  /* ---------------------------------- Render ---------------------------------- */
  function draw() {
    const host = document.getElementById('courses');
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / pageSize()));
    state.page = Math.min(state.page, pages);
    const slice = list.slice((state.page - 1) * pageSize(), state.page * pageSize());

    // Clase del contenedor según la vista
    host.className = state.vista === 'cards' ? 'grid grid-2' : 'course-list';
    host.innerHTML = slice.length
      ? slice.map((c, i) => (state.vista === 'cards' ? cardTpl(c, i) : rowTpl(c))).join('')
      : '<div class="card empty" style="grid-column:1/-1">No hay cursos con estos filtros.</div>';

    // Paginación
    const start = list.length ? (state.page - 1) * pageSize() + 1 : 0;
    document.getElementById('pager').innerHTML = `
      <span class="muted">Mostrando ${start}–${start ? start + slice.length - 1 : 0} de ${list.length} cursos</span>
      <div class="pager">
        <button type="button" data-p="prev" ${state.page === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
        ${Array.from({ length: pages }, (_, i) => `<button type="button" data-p="${i + 1}" class="${i + 1 === state.page ? 'active' : ''}" aria-label="Página ${i + 1}">${i + 1}</button>`).join('')}
        <button type="button" data-p="next" ${state.page === pages ? 'disabled' : ''} aria-label="Página siguiente">›</button>
      </div>`;
  }

  /* ------------------- Panel: Vencida / Vence hoy / Vence pronto ------------------- */
  function renderTasks() {
    const grupos = [['vencida', 'Vencida', 'error'], ['hoy', 'Vence hoy', 'warning'], ['pronto', 'Vence pronto', 'info']];
    document.getElementById('tasks').innerHTML = grupos.map(([g, t, b]) => {
      const items = TAREAS.filter((x) => x.grupo === g);
      return `<details class="task-group" open><summary>${t} <span class="badge ${b}">${items.length}</span></summary>
        ${items.length ? items.map((x) => `
          <a class="task" href="curso.html?cod=${encodeURIComponent(x.cod)}#entregas" title="${esc(x.titulo)} · ${esc(x.fecha)} ${esc(x.hora)}">
            <span class="cal ${g}"><small>${x.fecha === 'Hoy' ? 'Hoy' : MESES[Number(x.fecha.split('/')[1])]}</small><strong>${x.fecha === 'Hoy' ? new Date().getDate() : esc(x.fecha.split('/')[0])}</strong></span>
            <span><strong>${esc(x.titulo)}</strong><small>${esc(nombreCurso(x.cod))}</small><em class="${g}">${esc(x.fecha)} · ${esc(x.hora)}</em></span>
          </a>`).join('') : '<p class="muted" style="padding:8px 0">Nada pendiente.</p>'}
      </details>`;
    }).join('');
  }

  /* --------------------------------- Eventos --------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    renderTasks();

    // Filtros (cualquier cambio vuelve a la página 1)
    const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, (e) => { fn(e.target.value); state.page = 1; draw(); });
    on('q', 'input', (v) => { state.q = v.toLowerCase().trim(); });
    on('periodo', 'change', (v) => { state.periodo = v; });
    on('modalidad', 'change', (v) => { state.modalidad = v; });
    on('orden', 'change', (v) => { state.orden = v; });

    // Tabs En curso / Aprobados
    document.querySelectorAll('#tabs .tab').forEach((t) => t.addEventListener('click', () => {
      document.querySelectorAll('#tabs .tab').forEach((x) => x.classList.toggle('active', x === t));
      state.tab = t.dataset.tab; state.page = 1; draw();
    }));

    // Vista tarjetas / lista (se recuerda)
    const viewBtns = document.querySelectorAll('.view-toggle [data-view]');
    const setView = (v) => {
      state.vista = v; state.page = 1; save('zegel_cursos_vista', v);
      viewBtns.forEach((b) => { b.classList.toggle('active', b.dataset.view === v); b.setAttribute('aria-pressed', b.dataset.view === v); });
      draw();
    };
    viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

    // Paginación
    document.getElementById('pager').addEventListener('click', (e) => {
      const p = e.target.closest('[data-p]'); if (!p || p.disabled) return;
      state.page = p.dataset.p === 'prev' ? state.page - 1 : p.dataset.p === 'next' ? state.page + 1 : Number(p.dataset.p);
      draw();
      document.getElementById('main').scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Estrella de favorito: no navega, solo marca/desmarca
    const toggleFav = (el) => {
      const cod = el.dataset.fav;
      const quitar = favs.includes(cod);
      favs = quitar ? favs.filter((x) => x !== cod) : [...favs, cod];
      save('zegel_cursos_favoritos', favs);
      draw();
      // Mensaje que confirma la acción realizada
      const nombre = nombreCurso(cod);
      toast(quitar
        ? `«${nombre}» se quitó de tus favoritos.`
        : `«${nombre}» se agregó a tus favoritos. Aparecerá primero con «Favoritos primero».`, quitar ? 'info' : 'success');
    };
    const host = document.getElementById('courses');
    host.addEventListener('click', (e) => { const f = e.target.closest('[data-fav]'); if (f) { e.preventDefault(); toggleFav(f); } });
    host.addEventListener('keydown', (e) => { const f = e.target.closest('[data-fav]'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleFav(f); } });

    /* ---------- Panel de tareas minimizable (se recuerda el estado) ---------- */
    const layout = document.querySelector('.courses-layout');
    const tBtn = document.getElementById('tasksToggle');
    const setTasksMin = (min) => {
      layout.classList.toggle('tasks-min', min);
      tBtn.setAttribute('aria-expanded', String(!min));
      tBtn.setAttribute('aria-label', min ? 'Expandir tareas pendientes' : 'Minimizar tareas pendientes');
      tBtn.title = min ? 'Expandir' : 'Minimizar';
      save('zegel_tareas_minimizado', min);
    };
    tBtn.addEventListener('click', () => setTasksMin(!layout.classList.contains('tasks-min')));

    // Minimizado: tocar una fecha expande el panel y resalta esa tarea (no navega)
    document.getElementById('tasks').addEventListener('click', (e) => {
      const t = e.target.closest('.task');
      if (!t || !layout.classList.contains('tasks-min')) return;
      e.preventDefault();
      setTasksMin(false);
      t.classList.add('flash');
      t.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setTimeout(() => t.classList.remove('flash'), 1600);
    });
    setTasksMin(read('zegel_tareas_minimizado', false));

    setView(state.vista);
    hydrateIcons();
  });
})();
