/* ==========================================================================
   dashboard.js — Dashboard de dirección (solo administrador)
   Gráficos en SVG/HTML sin librerías:
   - Barras horizontales con nombre del instituto (la identidad no depende
     solo del color), valor en la punta y tooltip al pasar el mouse.
   - Deserción en "small multiples" (un gráfico por instituto) para no
     cruzar 4 líneas de colores parecidos (IDAT y Corriente se confunden
     con daltonismo protan).
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { esc, initials, getUser, userMenu } = window.UI;

  // Colores de serie (identidad de marca). Corriente usa su paso 400 (#3333EB)
  // porque el 500 (#0000E6) es demasiado oscuro para un gráfico (validado).
  const INST = [
    { key: 'idat', name: 'IDAT', color: '#722AE9' },
    { key: 'zegel', name: 'Zegel IPAE', color: '#FE004E' },
    { key: 'corriente', name: 'Corriente Alterna', color: '#3333EB' },
    { key: 'its', name: 'ITS', color: '#0085E8' }
  ];

  const MESES = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'];

  // Datos de ejemplo por periodo
  const DATA = {
    '2026-II': {
      idat: { matricula: 16420, morosidad: 10.4, asistencia: 89, riesgo: 420, desercion: [7.2, 6.9, 6.5, 6.1, 5.8, 5.6] },
      zegel: { matricula: 12850, morosidad: 13.9, asistencia: 87, riesgo: 312, desercion: [8.1, 7.9, 7.4, 7.2, 7.0, 6.8] },
      corriente: { matricula: 4380, morosidad: 9.1, asistencia: 91, riesgo: 96, desercion: [5.6, 5.4, 5.3, 5.1, 5.0, 4.9] },
      its: { matricula: 7630, morosidad: 12.7, asistencia: 86, riesgo: 205, desercion: [8.4, 8.0, 7.9, 7.7, 7.5, 7.4] }
    },
    '2026-I': {
      idat: { matricula: 15780, morosidad: 11.2, asistencia: 88, riesgo: 465, desercion: [7.9, 7.6, 7.5, 7.3, 7.2, 7.1] },
      zegel: { matricula: 12410, morosidad: 14.8, asistencia: 86, riesgo: 340, desercion: [8.8, 8.6, 8.5, 8.3, 8.2, 8.1] },
      corriente: { matricula: 4210, morosidad: 9.8, asistencia: 90, riesgo: 104, desercion: [6.1, 6.0, 5.9, 5.8, 5.7, 5.6] },
      its: { matricula: 7290, morosidad: 13.5, asistencia: 85, riesgo: 228, desercion: [9.0, 8.9, 8.7, 8.6, 8.5, 8.4] }
    }
  };

  const state = { periodo: '2026-II', inst: '' };
  const fmt = (n) => n.toLocaleString('es-PE');
  const tip = () => document.getElementById('tip');

  /* ------------------------------ Tooltip ------------------------------ */
  function showTip(e, html) {
    const t = tip();
    t.innerHTML = html;
    t.hidden = false;
    // Posición junto al cursor, sin salirse de la ventana
    const x = Math.min(e.clientX + 14, window.innerWidth - t.offsetWidth - 8);
    t.style.left = x + 'px';
    t.style.top = (e.clientY + 14) + 'px';
  }
  const hideTip = () => { tip().hidden = true; };

  /* ------------------------------ KPIs ------------------------------ */
  function renderKpis() {
    const d = DATA[state.periodo], prev = DATA['2026-I'];
    const keys = state.inst ? [state.inst] : INST.map((i) => i.key);
    // Agregados: matrícula suma; % ponderados por matrícula
    const agg = (src) => {
      const tot = keys.reduce((s, k) => s + src[k].matricula, 0);
      const w = (f) => keys.reduce((s, k) => s + src[k][f] * src[k].matricula, 0) / tot;
      return { matricula: tot, morosidad: w('morosidad'), asistencia: w('asistencia'),
        desercion: keys.reduce((s, k) => s + src[k].desercion.at(-1) * src[k].matricula, 0) / tot,
        riesgo: keys.reduce((s, k) => s + src[k].riesgo, 0) };
    };
    const a = agg(d), p = agg(prev);
    const delta = (cur, old, unit, inverse) => {
      if (state.periodo === '2026-I') return '<div class="foot">Periodo base de comparación</div>';
      const diff = cur - old, good = inverse ? diff < 0 : diff > 0;
      const txt = unit === '%' ? `${diff > 0 ? '+' : ''}${diff.toFixed(1)} pp` : `${diff > 0 ? '+' : ''}${((diff / old) * 100).toFixed(1)}%`;
      return `<div class="foot ${good ? 'up' : 'down'}">${diff > 0 ? '▲' : '▼'} ${txt} vs. 2026-I</div>`;
    };
    const tiles = [
      ['users', 'Estudiantes matriculados', fmt(a.matricula), delta(a.matricula, p.matricula, '#', false)],
      ['wallet', 'Morosidad', a.morosidad.toFixed(1) + '%', delta(a.morosidad, p.morosidad, '%', true)],
      ['check', 'Asistencia promedio', a.asistencia.toFixed(0) + '%', delta(a.asistencia, p.asistencia, '%', false)],
      ['alert', 'Estudiantes en riesgo', fmt(a.riesgo), `<div class="foot">Deserción del mes: ${a.desercion.toFixed(1)}%</div>`]
    ];
    document.getElementById('kpis').innerHTML = tiles.map(([ic, t, v, f]) => `
      <div class="card kpi"><div class="top">${t}<span class="ic" style="background:var(--c-inl-orange-50);color:var(--c-inl-orange)">${icon(ic)}</span></div>
      <div class="val">${v}</div>${f}</div>`).join('');
  }

  /* ---------------------- Barras horizontales ---------------------- */
  /**
   * @param {string} hostId  Contenedor.
   * @param {string} field   Campo de DATA a graficar.
   * @param {Function} label Formato del valor.
   * @param {number} max     Máximo del eje (valor "limpio").
   * @param {number[]} ticks Marcas del eje.
   */
  function barChart(hostId, field, label, max, ticks) {
    const d = DATA[state.periodo];
    const host = document.getElementById(hostId);
    host.innerHTML = `
      <div class="hbar">
        ${INST.map((i) => {
          const v = d[i.key][field];
          const dim = state.inst && state.inst !== i.key; // Atenuar los no seleccionados (no se repintan)
          return `
          <div class="hbar-row ${dim ? 'dim' : ''}" data-k="${i.key}">
            <span class="hbar-name">${esc(i.name)}</span>
            <div class="hbar-track">
              ${ticks.map((t) => `<span class="hbar-grid" style="left:${(t / max) * 100}%"></span>`).join('')}
              <span class="hbar-bar" style="width:${(v / max) * 100}%;background:${i.color}"></span>
              <span class="hbar-val" style="left:calc(${(v / max) * 100}% + 8px)">${label(v)}</span>
            </div>
          </div>`;
        }).join('')}
        <div class="hbar-axis"><span></span><div class="hbar-ticks">${ticks.map((t) => `<span style="left:${(t / max) * 100}%">${t >= 1000 ? t / 1000 + 'K' : t}</span>`).join('')}</div></div>
      </div>`;

    // Tooltip por barra (la zona activa es toda la fila, mayor que la barra)
    host.querySelectorAll('.hbar-row').forEach((row) => {
      const i = INST.find((x) => x.key === row.dataset.k), r = d[i.key];
      row.addEventListener('mousemove', (e) => showTip(e, `<span class="tip-dot" style="background:${i.color}"></span><strong>${esc(i.name)}</strong><br>${field === 'matricula' ? `${fmt(r.matricula)} estudiantes` : `${r.morosidad}% de morosidad`}`));
      row.addEventListener('mouseleave', hideTip);
    });
  }

  /* --------------------- Small multiples: deserción --------------------- */
  function sparkCards() {
    const d = DATA[state.periodo];
    const W = 260, H = 110, P = { l: 8, r: 34, t: 12, b: 22 };
    const yMin = 4, yMax = 10; // Escala común en todos los mini gráficos (comparables)
    const x = (i) => P.l + (i / (MESES.length - 1)) * (W - P.l - P.r);
    const y = (v) => P.t + (1 - (v - yMin) / (yMax - yMin)) * (H - P.t - P.b);

    document.getElementById('chDesercion').innerHTML = INST.map((inst) => {
      const s = d[inst.key].desercion, last = s.at(-1), diff = last - s[0];
      const dim = state.inst && state.inst !== inst.key;
      const pts = s.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      return `
      <div class="card spark ${dim ? 'dim' : ''}" data-k="${inst.key}">
        <div class="card-head" style="padding-bottom:0"><h4 style="font-size:var(--fs-md)">${esc(inst.name)}</h4>
          <span class="badge ${diff < 0 ? 'success' : 'error'}">${diff < 0 ? '▼' : '▲'} ${Math.abs(diff).toFixed(1)} pp</span></div>
        <div class="card-body" style="padding-top:6px">
          <svg viewBox="0 0 ${W} ${H}" class="spark-svg" role="img" aria-label="Deserción ${esc(inst.name)}: de ${s[0]}% a ${last}%">
            ${[6, 8].map((g) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(g)}" y2="${y(g)}" class="grid"/><text x="${W - P.r + 6}" y="${y(g) + 4}" class="tick">${g}%</text>`).join('')}
            <polygon points="${x(0)},${H - P.b} ${pts} ${x(s.length - 1)},${H - P.b}" fill="${inst.color}" opacity=".1"/>
            <polyline points="${pts}" fill="none" stroke="${inst.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
            <circle cx="${x(s.length - 1)}" cy="${y(last)}" r="4" fill="${inst.color}" stroke="#fff" stroke-width="2"/>
            <line class="cross" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" visibility="hidden"/>
            ${MESES.map((m, i) => `<text x="${x(i)}" y="${H - 6}" class="tick" text-anchor="middle">${m}</text>`).join('')}
            <rect class="hit" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
          </svg>
          <p class="spark-last"><strong>${last.toFixed(1)}%</strong> en noviembre</p>
        </div>
      </div>`;
    }).join('');

    // Crosshair + tooltip: se ubica en el mes más cercano al cursor
    document.querySelectorAll('#chDesercion .spark').forEach((card) => {
      const svg = card.querySelector('svg'), cross = svg.querySelector('.cross');
      const inst = INST.find((i) => i.key === card.dataset.k), s = d[inst.key].desercion;
      svg.addEventListener('mousemove', (e) => {
        const r = svg.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        const i = Math.max(0, Math.min(MESES.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (MESES.length - 1))));
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        showTip(e, `<span class="tip-dot" style="background:${inst.color}"></span><strong>${esc(inst.name)}</strong> · ${MESES[i]}<br>Deserción: ${s[i].toFixed(1)}%`);
      });
      svg.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    });
  }

  /* ------------------------- Vista de tabla ------------------------- */
  function tableView() {
    const d = DATA[state.periodo];
    document.getElementById('tableView').innerHTML = `
      <div class="table-card"><div class="table-scroll"><table class="data">
        <thead><tr><th>Instituto</th><th class="txt-right">Matrícula</th><th class="txt-right">Morosidad</th><th class="txt-right">Asistencia</th><th class="txt-right">En riesgo</th>${MESES.map((m) => `<th class="txt-right">Deserción ${m}</th>`).join('')}</tr></thead>
        <tbody>${INST.map((i) => { const r = d[i.key]; return `<tr><td><span class="app-dot" style="background:${i.color}"></span><strong>${esc(i.name)}</strong></td>
          <td class="txt-right">${fmt(r.matricula)}</td><td class="txt-right">${r.morosidad}%</td><td class="txt-right">${r.asistencia}%</td><td class="txt-right">${fmt(r.riesgo)}</td>
          ${r.desercion.map((v) => `<td class="txt-right">${v.toFixed(1)}%</td>`).join('')}</tr>`; }).join('')}</tbody>
      </table></div></div>`;
  }

  /* ----------------------------- Alertas ----------------------------- */
  function alertas() {
    const d = DATA[state.periodo];
    const peorMora = INST.reduce((a, b) => (d[b.key].morosidad > d[a.key].morosidad ? b : a));
    const masRiesgo = INST.reduce((a, b) => (d[b.key].riesgo > d[a.key].riesgo ? b : a));
    const list = [
      ['wallet', `${peorMora.name}: morosidad de ${d[peorMora.key].morosidad}%`, 'La más alta de los 4 institutos. Sugerido: recordatorio automático 3 días antes del vencimiento.', 'warning', 'Revisar'],
      ['alert', `${masRiesgo.name}: ${fmt(d[masRiesgo.key].riesgo)} estudiantes en riesgo académico`, 'Promedio menor a 13 o asistencia cerca del 70%. Sugerido: tutoría preventiva.', 'error', 'Prioridad'],
      ['chart', 'La deserción bajó en los 4 institutos', 'Tendencia descendente en los últimos 6 meses.', 'success', 'Positivo']
    ];
    document.getElementById('alertas').innerHTML = list.map(([ic, t, s, b, l]) => `
      <div class="todo-item"><span class="ic">${icon(ic)}</span><div class="txt"><strong>${esc(t)}</strong><small>${esc(s)}</small></div><span class="badge ${b}">${l}</span></div>`).join('');
  }

  function renderAll() {
    renderKpis();
    barChart('chMatricula', 'matricula', fmt, 20000, [0, 5000, 10000, 15000, 20000]);
    barChart('chMorosidad', 'morosidad', (v) => v.toFixed(1) + '%', 20, [0, 5, 10, 15, 20]);
    sparkCards();
    tableView();
    alertas();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userAvatar').textContent = initials(user.name);
    hydrateIcons();
    userMenu(document.getElementById('userBtn'), { ...user, email: user.email || 'aarcela@inlearning.edu.pe' }, '');

    // Filtros
    document.getElementById('fInst').insertAdjacentHTML('beforeend', INST.map((i) => `<option value="${i.key}">${esc(i.name)}</option>`).join(''));
    document.getElementById('fPeriodo').addEventListener('change', (e) => { state.periodo = e.target.value; renderAll(); });
    document.getElementById('fInst').addEventListener('change', (e) => { state.inst = e.target.value; renderAll(); });

    // Alternar gráficos ↔ tabla (accesibilidad: los datos también en texto)
    document.getElementById('toggleTable').addEventListener('click', (e) => {
      const tv = document.getElementById('tableView'), ch = document.getElementById('chDesercion');
      tv.hidden = !tv.hidden; ch.hidden = !tv.hidden;
      e.currentTarget.lastChild.textContent = tv.hidden ? ' Ver como tabla' : ' Ver como gráficos';
    });

    renderAll();
  });
})();
