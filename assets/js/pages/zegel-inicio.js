/* ==========================================================================
   zegel-inicio.js — Inicio del estudiante (Zegel IPAE)
   Widgets: matrícula, foco (próximo paso + riesgo), indicadores, horario
   semanal, pendientes, avance de carrera, avisos y accesos rápidos.
   "Personalizar inicio" guarda los widgets visibles en el navegador.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, toast, modal } = window.UI;
  const D = window.ZegelData;

  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const STORE_KEY = 'zegel_inicio_widgets_ocultos';

  /* ------------------------- Foco del día ------------------------- */
  function renderFocus() {
    // 1) Entrega más urgente (marcada como urgente; si no hay, la primera pendiente)
    let paso = null;
    Object.entries(D.ENTREGAS).forEach(([cod, list]) => list.forEach((e) => {
      if (e.estado === 'Pendiente' && (!paso || e.urgente)) paso = { ...e, cod };
    }));
    // 2) Primer curso en riesgo
    const riesgo = D.CURSOS.find(D.enRiesgo);

    document.getElementById('focus').innerHTML = `
      ${paso ? `
      <article class="card focus-card next">
        <span class="focus-ic">${icon('task', 'ico-lg')}</span>
        <div class="focus-txt">
          <span class="caption">Tu próximo paso</span>
          <h4>${esc(paso.titulo)}</h4>
          <p>${esc(D.nombreCurso(paso.cod))} · vence <strong>${esc(paso.vence)}</strong></p>
        </div>
        <a class="btn btn-primary" href="curso.html?cod=${encodeURIComponent(paso.cod)}#entregas">Ir a la entrega ${icon('arrow-right')}</a>
      </article>` : ''}
      ${riesgo ? `
      <article class="card focus-card risk">
        <span class="focus-ic">${icon('alert', 'ico-lg')}</span>
        <div class="focus-txt">
          <span class="caption">Atención · ${esc(riesgo.nombre)}</span>
          <h4>Necesitas ${Math.max(0, D.notaNecesariaFinal(riesgo)).toFixed(1)} en el examen final</h4>
          <p>Promedio actual ${D.promedioParcial(riesgo).toFixed(1)} (aprueba con ${D.NOTA_APROBATORIA}) · asistencia ${riesgo.asistencia}% (mínimo 70%)</p>
        </div>
        <a class="btn btn-outline" href="curso.html?cod=${encodeURIComponent(riesgo.cod)}#notas">Calcular mi nota</a>
      </article>` : ''}`;
  }

  /* ---------------------- Horario semanal ---------------------- */
  function renderWeek() {
    const today = new Date();
    const todayIdx = (today.getDay() + 6) % 7;            // 0 = lunes
    const monday = new Date(today); monday.setDate(today.getDate() - todayIdx);
    document.getElementById('monthLabel').textContent = today.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });

    // Tira de 7 días; un punto indica que ese día hay clases
    document.getElementById('week').innerHTML = DIAS.map((d, i) => {
      const date = new Date(monday); date.setDate(monday.getDate() + i);
      return `<button type="button" role="tab" class="day ${i === todayIdx ? 'active' : ''}" data-i="${i}" aria-selected="${i === todayIdx}">
        <small>${d}</small><strong>${date.getDate()}</strong>${D.HORARIO[i].length ? '<span class="has"></span>' : ''}</button>`;
    }).join('');

    const showDay = (i) => {
      const clases = D.HORARIO[i];
      document.getElementById('agenda').innerHTML = clases.length
        ? clases.map((c) => `
          <div class="agenda-item ${i < todayIdx ? 'past' : ''}">
            <div class="hour">${c.ini}<small>${c.fin}</small></div>
            <span class="bar"></span>
            <div><h5>${esc(D.nombreCurso(c.cod))}</h5><p>${esc(c.aula)}</p></div>
            ${c.aula.startsWith('Zoom') && i === todayIdx ? `<a class="btn btn-primary btn-sm" href="#" data-soon>${icon('video')} Unirme</a>` : `<a class="btn btn-ghost btn-sm" href="curso.html?cod=${c.cod}">Ver curso</a>`}
          </div>`).join('')
        : `<div class="empty-mini">${icon('calendar')}<span>No tienes clases programadas este día.</span></div>`;
    };

    document.getElementById('week').addEventListener('click', (e) => {
      const b = e.target.closest('.day'); if (!b) return;
      document.querySelectorAll('#week .day').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); });
      showDay(Number(b.dataset.i));
    });
    showDay(todayIdx);
  }

  /* ------------------------- Pendientes ------------------------- */
  function renderTodo() {
    const label = { vencida: ['error', 'Vencida'], hoy: ['warning', 'Hoy'], pronto: ['info', 'Pronto'] };
    document.getElementById('todo').innerHTML = D.TAREAS.slice(0, 4).map((t) => `
      <a class="todo-item" href="curso.html?cod=${encodeURIComponent(t.cod)}#entregas" style="text-decoration:none;color:inherit">
        <span class="ic">${icon('task')}</span>
        <div class="txt"><strong>${esc(t.titulo)}</strong><small>${esc(D.nombreCurso(t.cod))} · ${esc(t.fecha)} ${esc(t.hora)}</small></div>
        <span class="badge ${label[t.grupo][0]}">${label[t.grupo][1]}</span>
      </a>`).join('');
  }

  /* --------------------- Avance de carrera --------------------- */
  /** Anillo de progreso SVG (porcentaje en el centro). */
  function ring(pct) {
    const r = 34, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 84 84" class="ring" role="img" aria-label="${pct}%">
      <circle cx="42" cy="42" r="${r}" class="ring-bg"/>
      <circle cx="42" cy="42" r="${r}" class="ring-fg" stroke-dasharray="${(pct / 100) * c} ${c}" transform="rotate(-90 42 42)"/>
      <text x="42" y="47" text-anchor="middle">${pct}%</text></svg>`;
  }

  function renderAvance() {
    const A = D.AVANCE;
    const pc = Math.round((A.cursos.aprobados / A.cursos.total) * 100);
    const pk = Math.round((A.creditos.aprobados / A.creditos.total) * 100);
    document.getElementById('avance').innerHTML = `
      <div class="avance-rings">
        <div class="ring-card">${ring(pc)}<div><small>Cursos aprobados</small><strong>${A.cursos.aprobados}</strong> <span class="muted">/ ${A.cursos.total}</span><p class="muted">Faltan ${A.cursos.total - A.cursos.aprobados} cursos</p></div></div>
        <div class="ring-card">${ring(pk)}<div><small>Créditos aprobados</small><strong>${A.creditos.aprobados}</strong> <span class="muted">/ ${A.creditos.total}</span><p class="muted">Faltan ${A.creditos.total - A.creditos.aprobados} créditos</p></div></div>
      </div>
      <div class="avance-path">
        <span class="caption">Camino a titularte</span>
        <ol class="stepper">
          ${A.etapas.map((e) => `<li class="${e.estado}"><span class="dot">${e.estado === 'completado' ? icon('check') : ''}</span><strong>${esc(e.nombre)}</strong><small>${esc(e.detalle)}</small></li>`).join('')}
        </ol>
        <div class="cycles">${Array.from({ length: A.ciclos.total }, (_, i) => `<span class="${i + 1 < A.ciclos.actual ? 'ok' : i + 1 === A.ciclos.actual ? 'now' : ''}">${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</span>`).join('')}</div>
        <div class="req">
          <span class="caption">Para egresar</span>
          ${A.requisitos.map((r) => `<div class="req-row"><span>${r.ok ? icon('check') : icon('clock')} ${esc(r.nombre)}</span><strong>${esc(r.valor)}</strong></div>`).join('')}
          <span class="caption" style="margin-top:8px">Trámites frecuentes</span>
          ${['Constancia de estudios', 'Constancia de orden de mérito'].map((t) => `<div class="req-row"><span>${icon('file')} ${t}</span><a class="btn btn-primary btn-sm" href="tramites.html#nueva">Solicitar</a></div>`).join('')}
        </div>
      </div>`;
  }

  /* --------------------------- Avisos --------------------------- */
  function renderAvisos() {
    const AVISOS = [
      { ic: 'calendar', t: 'Exámenes finales del 9 al 13 de diciembre', s: 'Revisa tu rol de exámenes en Horario.' },
      { ic: 'award', t: 'Inscripciones abiertas para Experiencias Formativas', s: 'Hasta el 15/12 desde Trámites.' },
      { ic: 'info', t: 'Mantenimiento programado del campus virtual', s: 'Domingo 06/12 de 00:00 a 04:00.' }
    ];
    document.getElementById('avisos').innerHTML = AVISOS.map((a) => `
      <div class="todo-item">
        <span class="ic" style="background:var(--brand-50);color:var(--brand)">${icon(a.ic)}</span>
        <div class="txt"><strong>${esc(a.t)}</strong><small>${esc(a.s)}</small></div>
      </div>`).join('');
  }

  /* ---------------------- Personalizar inicio ---------------------- */
  // localStorage puede fallar (modo privado, vista previa): siempre con try/catch
  const readHidden = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; } };
  const saveHidden = (list) => { try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch { /* sin persistencia */ } };

  /** Aplica la visibilidad y ajusta filas donde quedó un solo widget. */
  function applyWidgets() {
    const hidden = readHidden();
    document.querySelectorAll('[data-widget]').forEach((w) => { w.hidden = hidden.includes(w.dataset.widget); });
    document.querySelectorAll('.widget-row').forEach((row) => {
      const visibles = [...row.children].filter((c) => !c.hidden).length;
      row.hidden = visibles === 0;
      row.classList.toggle('solo', visibles === 1);
    });
  }

  function customize() {
    const hidden = readHidden();
    const widgets = [...document.querySelectorAll('[data-widget]')];
    modal({
      title: 'Personalizar inicio',
      saveText: 'Guardar',
      body: `
        <p class="muted">Elige qué bloques quieres ver en tu inicio.</p>
        <div class="widget-list">${widgets.map((w) => `
          <label class="check"><input type="checkbox" name="w" value="${w.dataset.widget}" ${hidden.includes(w.dataset.widget) ? '' : 'checked'}> ${esc(w.dataset.label)}</label>`).join('')}
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="resetW" style="justify-self:start">Restablecer predeterminado</button>`,
      onSave: (form) => {
        const off = [...form.querySelectorAll('input[name="w"]:not(:checked)')].map((i) => i.value);
        saveHidden(off);
        applyWidgets();
        toast('Inicio actualizado.', 'success');
      }
    });
    document.getElementById('resetW').addEventListener('click', () => document.querySelectorAll('.widget-list input').forEach((i) => { i.checked = true; }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderFocus();
    renderWeek();
    renderTodo();
    renderAvance();
    renderAvisos();
    hydrateIcons();
    applyWidgets();

    document.getElementById('customize').addEventListener('click', customize);
    document.getElementById('matricula').addEventListener('click', () => toast('El proceso de matrícula se diseña en la siguiente iteración.'));
  });
})();
