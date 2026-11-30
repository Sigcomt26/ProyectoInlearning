/* ==========================================================================
   zegel-tramites.js — Mis solicitudes con seguimiento por etapas
   (Registrada → Pagada → En proceso → Lista) y catálogo de trámites.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, money, toast, modal } = window.UI;
  const D = window.ZegelData;

  let solicitudes = D.SOLICITUDES.map((s) => ({ ...s }));

  /** Texto de ayuda según la etapa actual. */
  const ayuda = (s) => [
    `Paga ${money(s.costo)} para que iniciemos tu trámite.`,
    'Pago confirmado. Tu solicitud entrará a proceso en breve.',
    'Estamos preparando tu documento.',
    s.entrega.startsWith('Digital') ? 'Listo: lo enviamos a tu correo institucional.' : `Listo para recoger en ${s.entrega}.`
  ][s.etapa];

  function drawMis() {
    document.getElementById('mis').innerHTML = solicitudes.map((s) => `
      <article class="card sol">
        <div class="sol-head">
          <div>
            <small class="muted">${esc(s.cod)} · registrada el ${esc(s.fecha)}</small>
            <h4>${esc(s.tramite)}</h4>
          </div>
          <span class="badge ${s.etapa === 3 ? 'success' : s.etapa === 0 ? 'warning' : 'info'}">${esc(D.ETAPAS_TRAMITE[s.etapa])}</span>
        </div>
        <ol class="stepper sol-steps">
          ${D.ETAPAS_TRAMITE.map((e, i) => `<li class="${i < s.etapa || (i === s.etapa && i === 3) ? 'completado' : i === s.etapa ? 'en-curso' : ''}">
            <span class="dot">${i < s.etapa || (i === s.etapa && i === 3) ? icon('check') : ''}</span><strong>${esc(e)}</strong></li>`).join('')}
        </ol>
        <div class="sol-foot">
          <span class="muted">${icon('info')} ${esc(ayuda(s))}</span>
          <span style="display:flex;gap:8px">
            ${s.etapa === 0 ? `<a class="btn btn-primary btn-sm" href="pagos.html">${icon('card')} Pagar ${money(s.costo)}</a>` : ''}
            ${s.etapa === 3 && s.entrega.startsWith('Digital') ? `<button class="btn btn-outline btn-sm" type="button" data-dl="${esc(s.cod)}">${icon('download')} Descargar</button>` : ''}
          </span>
        </div>
      </article>`).join('');
  }

  function drawCatalogo() {
    document.getElementById('catalogo').innerHTML = D.TRAMITES_CATALOGO.map((t) => `
      <div class="card cat">
        <span class="focus-ic">${icon('file', 'ico-lg')}</span>
        <h4>${esc(t.nombre)}</h4>
        <div class="cat-meta"><span>${money(t.costo)}</span><span>${icon('clock')} ${esc(t.plazo)}</span>${t.digital ? '<span class="badge success">Digital</span>' : '<span class="badge neutral">Presencial</span>'}</div>
        <button class="btn btn-primary" type="button" data-req="${t.id}">Solicitar</button>
      </div>`).join('');
  }

  /** Modal de nueva solicitud. */
  function solicitar(id) {
    const t = D.TRAMITES_CATALOGO.find((x) => x.id === id);
    modal({
      title: `Solicitar: ${t.nombre}`,
      saveText: 'Registrar solicitud',
      body: `
        <div class="form-grid">
          <div class="field"><label for="t-copias">Copias</label><input class="input" id="t-copias" type="number" min="1" max="5" value="1"></div>
          <div class="field"><label for="t-entrega">Entrega</label>
            <select class="select" id="t-entrega">${t.digital ? '<option>Digital (correo)</option>' : ''}<option>Sede Lima Centro</option><option>Sede Independencia</option></select></div>
          <div class="field full"><label for="t-motivo">Motivo (opcional)</label><input class="input" id="t-motivo" placeholder="Ej. trámite para prácticas"></div>
        </div>
        <div class="pay-summary" style="padding:14px 18px"><span class="caption">Costo</span><span class="amount" style="font-size:var(--fs-h3)">${money(t.costo)}</span></div>`,
      onSave: (form) => {
        const n = String(solicitudes.length + 499).padStart(4, '0');
        solicitudes = [{ cod: `SOL-2026-${n}`, tramite: t.nombre, fecha: new Date().toLocaleDateString('es-PE'), etapa: 0, entrega: form.querySelector('#t-entrega').value, costo: t.costo * Number(form.querySelector('#t-copias').value || 1) }, ...solicitudes];
        drawMis(); hydrateIcons();
        document.querySelector('.tab[data-tab="mis"]').click();
        toast('Solicitud registrada. Realiza el pago para continuar.', 'success');
      }
    });
  }

  /** Tabs sincronizadas con #hash (#nueva abre el catálogo). */
  function showTab(k) {
    document.querySelectorAll('#tabs .tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === k));
    document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== k; });
  }

  document.addEventListener('DOMContentLoaded', () => {
    drawMis();
    drawCatalogo();
    hydrateIcons();
    document.querySelectorAll('#tabs .tab').forEach((t) => t.addEventListener('click', () => { history.replaceState(null, '', '#' + t.dataset.tab); showTab(t.dataset.tab); }));
    showTab(location.hash === '#nueva' ? 'nueva' : 'mis');
    window.addEventListener('hashchange', () => showTab(location.hash === '#nueva' ? 'nueva' : 'mis'));
    document.getElementById('catalogo').addEventListener('click', (e) => { const b = e.target.closest('[data-req]'); if (b) solicitar(b.dataset.req); });
    document.getElementById('mis').addEventListener('click', (e) => { const b = e.target.closest('[data-dl]'); if (b) toast(`Descargando ${b.dataset.dl}.pdf…`, 'success'); });
  });
})();
