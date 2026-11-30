/* ==========================================================================
   zegel-actividad.js — Línea de tiempo: Importante / Próximo / Reciente.
   Cada ítem lleva al curso; los ítems importantes se pueden descartar.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, toast } = window.UI;
  const D = window.ZegelData;

  // Ícono y destino (pestaña del curso) por tipo de actividad
  const TIPO = {
    entrega: { ic: 'task', tab: 'entregas' },
    examen: { ic: 'calendar', tab: 'contenido' },
    nota: { ic: 'chart', tab: 'notas' },
    material: { ic: 'file', tab: 'contenido' },
    anuncio: { ic: 'bell', tab: 'anuncios' }
  };
  const GRUPOS = [['importante', 'Importante'], ['proximo', 'Próximo'], ['reciente', 'Reciente']];

  let items = D.ACTIVIDAD.map((a, i) => ({ ...a, id: i }));
  let filtro = '';

  function draw() {
    const host = document.getElementById('timeline');
    host.innerHTML = GRUPOS.map(([g, t]) => {
      const list = items.filter((a) => a.grupo === g && (!filtro || a.tipo === filtro));
      if (!list.length) return '';
      return `
      <section class="tl-group ${g}">
        <h3><span class="tl-node"></span>${t}</h3>
        ${list.map((a) => `
          <div class="tl-item">
            <span class="tl-date">${esc(a.fecha)}</span>
            <span class="tl-ic">${icon(TIPO[a.tipo].ic)}</span>
            <a class="tl-body" href="curso.html?cod=${encodeURIComponent(a.cod)}#${TIPO[a.tipo].tab}">
              <small>${esc(D.nombreCurso(a.cod))}</small>
              <strong>${esc(a.titulo)}</strong>
              <span>${esc(a.detalle)}</span>
            </a>
            ${g === 'importante' ? `<button class="btn btn-outline btn-sm" type="button" data-dismiss="${a.id}">Descartar</button>` : ''}
          </div>`).join('')}
      </section>`;
    }).join('') || '<div class="card empty">No hay actividad con este filtro.</div>';
  }

  document.addEventListener('DOMContentLoaded', () => {
    draw();
    hydrateIcons();
    document.getElementById('filtro').addEventListener('change', (e) => { filtro = e.target.value; draw(); });
    document.getElementById('timeline').addEventListener('click', (e) => {
      const b = e.target.closest('[data-dismiss]');
      if (!b) return;
      items = items.filter((a) => a.id !== Number(b.dataset.dismiss));
      draw();
      toast('Aviso descartado.', 'success');
    });
  });
})();
