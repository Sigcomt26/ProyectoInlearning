/* ==========================================================================
   zegel-admin-dashboard.js — Resumen del instituto para el administrador de Zegel.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { esc } = window.UI;
  const { badge, ocupacion } = window.AdminUI;
  const D = window.ZegelAdmin;

  const DATA = {
    '2026-II': { matriculados: 4812, delta: '+3.1 %', preinscritos: 318, recaudo: 'S/ 1.84 M', morosidad: '11.8 %', descuentos: 612,
      productos: [['Desarrollo de sistemas', 1240], ['Contabilidad', 1105], ['Administración', 980], ['Marketing', 702], ['Logística', 485], ['Extensión y talleres', 300]],
      embudo: [['Leads (CRM)', 1860], ['Preinscritos', 742], ['Con pago', 521], ['Matriculados', 438]] },
    '2026-I': { matriculados: 4668, delta: 'Base', preinscritos: 0, recaudo: 'S/ 1.79 M', morosidad: '12.4 %', descuentos: 540,
      productos: [['Desarrollo de sistemas', 1190], ['Contabilidad', 1090], ['Administración', 965], ['Marketing', 690], ['Logística', 470], ['Extensión y talleres', 263]],
      embudo: [['Leads (CRM)', 1710], ['Preinscritos', 690], ['Con pago', 498], ['Matriculados', 421]] }
  };
  const fmt = (n) => n.toLocaleString('es-PE');

  function barras(items, max) {
    return `<div class="hbar">${items.map(([n, v]) => `
      <div class="hbar-row" title="${esc(n)}: ${fmt(v)}"><span class="hbar-name">${esc(n)}</span>
        <div class="hbar-track"><span class="hbar-bar" style="width:${(v / max) * 100}%;background:var(--brand)"></span><span class="hbar-val" style="left:calc(${(v / max) * 100}% + 8px)">${fmt(v)}</span></div></div>`).join('')}</div>`;
  }

  function pinta(per) {
    const d = DATA[per];
    const tones = ['pink', 'amber', 'green', 'violet'];
    const tiles = [
      ['users', 'Estudiantes matriculados', fmt(d.matriculados), d.delta === 'Base' ? 'Periodo base de comparación' : `▲ ${d.delta} vs. 2026-I`, 'up'],
      ['user-plus', 'Preinscritos por matricular', fmt(d.preinscritos), 'Esperan pago o documentos', ''],
      ['wallet', 'Recaudación del periodo', d.recaudo, `Morosidad ${d.morosidad}`, ''],
      ['percent', 'Alumnos con descuento', fmt(d.descuentos), 'Becas, convenios y referidos', '']
    ];
    document.getElementById('kpis').innerHTML = tiles.map(([ic, t, v, f, c], i) => `
      <div class="card kpi"><div class="top">${t}<span class="ic tone-${tones[i]}">${icon(ic)}</span></div><div class="val">${v}</div><div class="foot ${c}">${f}</div></div>`).join('');
    document.getElementById('chProd').innerHTML = barras(d.productos, 1400);
    document.getElementById('chEmbudo').innerHTML = barras(d.embudo, 2000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sel = document.getElementById('fPeriodo');
    sel.addEventListener('change', () => pinta(sel.value));
    pinta(sel.value);

    // Promociones con mayor ocupación (las que están por llenarse)
    const top = D.PROMOCIONES.filter((p) => p.cupo > 0 && p.estado !== 'Cerrada').sort((a, b) => b.matriculados / b.cupo - a.matriculados / a.cupo).slice(0, 5);
    document.getElementById('ocup').innerHTML = top.map((p) => `
      <div class="occ-row"><div><strong>${esc(p.codigo)}</strong><small class="muted">${esc(p.sede)} · ${p.secciones} secciones</small></div>${ocupacion(p.matriculados, p.cupo)}${badge(p.estado)}</div>`).join('');

    const alertas = [
      ['task', '318 preinscritos sin matricular', '124 tienen pago registrado pero les faltan documentos. Sugerido: recordatorio por correo y WhatsApp.', 'warning', 'Revisar'],
      ['layers', 'La sección DSI-LCE-I-B llegó al 100 % de su cupo', 'Hay 22 preinscritos en lista de espera. Sugerido: abrir una sección adicional en turno tarde.', 'error', 'Prioridad'],
      ['calendar', 'Cierra la matrícula regular 2027-I en 18 días', 'Después se cobra matrícula extemporánea. 9 promociones siguen en borrador.', 'info', 'Cronograma'],
      ['award', 'Beca excelencia: 64 alumnos alcanzados', 'Revisa que la lista cumpla las condiciones antes del cierre.', 'success', 'Descuentos']
    ];
    document.getElementById('alertas').innerHTML = alertas.map(([ic, t, s, b, l]) => `
      <div class="todo-item"><span class="ic">${icon(ic)}</span><div class="txt"><strong>${esc(t)}</strong><small>${esc(s)}</small></div><span class="badge ${b}">${l}</span></div>`).join('');
    hydrateIcons();
  });
})();
