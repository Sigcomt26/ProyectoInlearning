/* ==========================================================================
   zegel-admin-ui.js — Utilidades compartidas de las pantallas de administrador
   (badges de estado, barra de ocupación y asistente por pasos en un modal).
   ========================================================================== */
(function () {
  'use strict';

  const { esc, toast, modal } = window.UI;

  const TONO = {
    'Activo': 'success', 'En curso': 'success', 'Abierta': 'info', 'Programado': 'info', 'Matriculado': 'success', 'Pagado': 'success', 'Completos': 'success', 'Aprobado': 'success',
    'Borrador': 'neutral', 'Cerrado': 'neutral', 'Cerrada': 'neutral', 'Inactivo': 'neutral', 'Vencido': 'neutral', 'Retirado': 'neutral',
    'Preinscrito': 'warning', 'Pendiente': 'warning', 'En revisión': 'warning', 'Observado': 'error'
  };
  const badge = (txt) => `<span class="badge ${TONO[txt] || (/^Faltan/.test(txt) ? 'error' : 'neutral')}">${esc(txt)}</span>`;

  /** Barra de ocupación con el texto "matriculados / cupo". */
  function ocupacion(m, c) {
    if (!c) return '<span class="muted">Sin cupos</span>';
    const p = Math.round((m / c) * 100);
    const tono = p >= 100 ? 'var(--error)' : p >= 85 ? 'var(--warning)' : 'var(--brand)';
    return `<div class="occ"><div class="progress" role="img" aria-label="${p}% de ocupación"><span style="width:${Math.min(p, 100)}%;background:${tono}"></span></div><small>${m} / ${c} · ${p}%</small></div>`;
  }

  /**
   * Asistente por pasos dentro de un modal.
   * @param {object} o  { title, steps:[{label, html(data), read?(form,data)->false|void}], finishText, onFinish(data) }
   * Cada paso pinta su HTML; "read" guarda lo ingresado y puede devolver false (no avanzar) o 'repaint' (repintar el mismo paso).
   */
  function wizard(o) {
    const data = {};
    let i = 0;
    const m = modal({
      title: o.title, saveText: 'Siguiente', width: '780px',
      body: '<div class="wz"><ol class="wz-steps"></ol><div class="wz-body"></div></div>',
      onSave: (frm) => {
        const st = o.steps[i];
        const res = st.read ? st.read(frm, data) : undefined;
        if (res === 'repaint') { paint(); return false; }
        if (res === false) return false;
        if (i < o.steps.length - 1) { i += 1; paint(); return false; }
        o.onFinish(data);
        return true;
      }
    });
    const frm = m.form;
    const next = frm.querySelector('button[type=submit]');
    const foot = frm.querySelector('.modal-foot');
    const back = document.createElement('button');
    back.type = 'button'; back.className = 'btn btn-ghost'; back.textContent = 'Atrás';
    back.addEventListener('click', () => { if (i > 0) { i -= 1; paint(); } });
    foot.insertBefore(back, next);

    function paint() {
      frm.querySelector('.wz-steps').innerHTML = o.steps.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}"><span>${k < i ? '✓' : k + 1}</span>${esc(s.label)}</li>`).join('');
      frm.querySelector('.wz-body').innerHTML = o.steps[i].html(data);
      back.hidden = i === 0;
      next.textContent = i === o.steps.length - 1 ? (o.finishText || 'Finalizar') : 'Siguiente';
      const first = frm.querySelector('.wz-body input, .wz-body select');
      if (first) first.focus();
    }
    paint();
    return m;
  }

  const opts = (list, sel) => list.map((x) => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');

  window.AdminUI = { badge, ocupacion, wizard, opts, toast };
})();
