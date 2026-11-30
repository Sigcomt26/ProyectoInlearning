/* ==========================================================================
   zegel-pagos.js — Pagos del estudiante: pendientes, pagados y flujo de pago
   (demostración: no procesa pagos reales)
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, money, toast, modal, dataTable } = window.UI;

  // Cuotas de ejemplo
  let CUOTAS = [
    { id: 1, concepto: 'Matrícula', periodo: '2026-II', monto: 480, vence: '10/08/2026', pago: '08/08/2026', comprobante: 'Boleta B001-20451', estado: 'Pagado' },
    { id: 2, concepto: 'Cuota 1', periodo: '2026-II', monto: 420, vence: '05/09/2026', pago: '03/09/2026', comprobante: 'Boleta B001-21877', estado: 'Pagado' },
    { id: 3, concepto: 'Cuota 2', periodo: '2026-II', monto: 420, vence: '05/10/2026', pago: '05/10/2026', comprobante: 'Factura F001-0932', estado: 'Pagado' },
    { id: 4, concepto: 'Cuota 3', periodo: '2026-II', monto: 420, vence: '05/11/2026', pago: '06/11/2026', comprobante: 'Boleta B001-23310', estado: 'Pagado' },
    { id: 5, concepto: 'Cuota 4', periodo: '2026-II', monto: 420, vence: '20/11/2026', pago: '', comprobante: '', estado: 'Vencido' },
    { id: 6, concepto: 'Cuota 5', periodo: '2026-II', monto: 420, vence: '05/12/2026', pago: '', comprobante: '', estado: 'Pendiente' },
    { id: 7, concepto: 'Constancia de estudios', periodo: '2026-II', monto: 35, vence: '15/12/2026', pago: '', comprobante: '', estado: 'Pendiente' }
  ];

  let tab = 'pend';
  let table = null;

  const isPend = (c) => c.estado !== 'Pagado';
  const badge = (e) => `<span class="badge ${e === 'Pagado' ? 'success' : e === 'Vencido' ? 'error' : 'warning'}">${esc(e)}</span>`;

  /** Actualiza el resumen superior (total y próximo vencimiento). */
  function summary() {
    const pend = CUOTAS.filter(isPend);
    const total = pend.reduce((s, c) => s + c.monto, 0);
    document.getElementById('totalPend').textContent = money(total);
    const venc = pend.find((c) => c.estado === 'Vencido');
    document.getElementById('nextDue').innerHTML = !pend.length
      ? 'Estás al día. ¡Gracias!'
      : venc ? `<span style="color:var(--error);font-weight:700">${esc(venc.concepto)} vencida desde ${esc(venc.vence)}</span>` : `Próximo vencimiento: ${esc(pend[0].vence)}`;
    document.getElementById('payBtn').disabled = !pend.length;
  }

  /** Columnas según la tab activa. */
  function columns() {
    const base = [
      { field: 'concepto', header: 'Concepto', render: (r) => `<strong>${esc(r.concepto)}</strong>` },
      { field: 'periodo', header: 'Periodo' },
      { field: 'monto', header: 'Monto', className: 'txt-right', render: (r) => money(r.monto) }
    ];
    return tab === 'pend'
      ? [...base, { field: 'vence', header: 'Vencimiento' }, { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }]
      : [...base, { field: 'pago', header: 'Fecha de pago' }, { field: 'comprobante', header: 'Comprobante' }, { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }];
  }

  function drawTable() {
    const host = document.getElementById('table');
    table = dataTable(host, {
      rows: CUOTAS.filter((c) => (tab === 'pend' ? isPend(c) : !isPend(c))),
      searchPlaceholder: 'Buscar concepto o comprobante',
      toolbarRight: `<select class="select" style="min-height:38px;width:auto" aria-label="Periodo"><option>2026-II</option><option>2026-I</option></select>`,
      columns: columns(),
      actions: tab === 'pend'
        ? [{ key: 'pay', icon: 'card', label: 'Pagar', onClick: (r) => payFlow([r.id]) }]
        : [{ key: 'dl', icon: 'download', label: 'Descargar comprobante', onClick: (r) => toast(`Descargando ${r.comprobante}…`, 'success') }]
    });
  }

  /** Modal de pago: selección de cuotas y medio de pago. */
  function payFlow(preselected) {
    const pend = CUOTAS.filter(isPend);
    const sel = preselected || pend.map((c) => c.id);
    const ctl = modal({
      title: 'Pagar en línea',
      saveText: 'Continuar al pago',
      width: '600px',
      body: `
        <div style="display:grid;gap:8px">
          <span class="caption">1. Selecciona qué pagar</span>
          ${pend.map((c) => `
            <label class="unit" style="cursor:pointer">
              <input type="checkbox" name="cuota" value="${c.id}" ${sel.includes(c.id) ? 'checked' : ''} style="accent-color:var(--brand);width:18px;height:18px">
              <div class="txt"><strong>${esc(c.concepto)}</strong><small>Vence ${esc(c.vence)}</small></div>
              ${badge(c.estado)}<strong style="min-width:90px;text-align:right">${money(c.monto)}</strong>
            </label>`).join('')}
        </div>
        <div style="display:grid;gap:8px">
          <span class="caption">2. Medio de pago</span>
          <div class="grid grid-3" style="gap:10px">
            ${[['card', 'Tarjeta'], ['building', 'Banca por internet'], ['wallet', 'Yape / Plin']].map(([ic, t], i) => `
              <label class="unit" style="cursor:pointer;flex-direction:column;align-items:flex-start;gap:6px">
                <input type="radio" name="medio" value="${t}" ${i === 0 ? 'checked' : ''} style="accent-color:var(--brand)">
                ${icon(ic)}<strong>${t}</strong>
              </label>`).join('')}
          </div>
        </div>
        <div class="pay-summary" style="padding:14px 18px"><span class="caption">Total a pagar</span><span class="amount" id="payTotal" style="font-size:var(--fs-h3)">S/ 0.00</span></div>`,
      onSave: (form) => {
        const ids = [...form.querySelectorAll('input[name="cuota"]:checked')].map((i) => Number(i.value));
        if (!ids.length) { toast('Selecciona al menos una cuota.'); return false; }
        // Simulación: marca como pagadas y genera comprobante
        CUOTAS = CUOTAS.map((c) => ids.includes(c.id) ? { ...c, estado: 'Pagado', pago: '27/11/2026', comprobante: `Boleta B001-${24000 + c.id}` } : c);
        summary();
        drawTable();
        toast(`Pago registrado: ${ids.length} concepto(s).`, 'success');
      }
    });

    // Recalcula el total cuando cambia la selección
    const recalc = () => {
      const ids = [...ctl.form.querySelectorAll('input[name="cuota"]:checked')].map((i) => Number(i.value));
      ctl.form.querySelector('#payTotal').textContent = money(CUOTAS.filter((c) => ids.includes(c.id)).reduce((s, c) => s + c.monto, 0));
    };
    ctl.form.addEventListener('change', recalc);
    recalc();
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    summary();
    drawTable();

    // Tabs
    document.querySelectorAll('#tabs .tab').forEach((t) => t.addEventListener('click', () => {
      document.querySelectorAll('#tabs .tab').forEach((x) => x.classList.toggle('active', x === t));
      tab = t.dataset.tab;
      drawTable();
    }));

    document.getElementById('payBtn').addEventListener('click', () => payFlow());
  });
})();
