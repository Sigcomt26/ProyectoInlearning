/* ==========================================================================
   zegel-descuentos.js — Descuentos (Smart): por condiciones, por monto,
   individuales y referidos. Los descuentos por monto se convierten a porcentaje
   por alumno y, si hay varios, se aplica el más conveniente.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { esc, toast, modal, dataTable } = window.UI;
  const { badge, opts } = window.AdminUI;
  const D = window.ZegelAdmin;

  const TIPOS = ['Por condiciones', 'Por monto', 'Individual', 'Referidos'];
  const CONDICIONES = ['Alumno nuevo', 'Promedio alto (≥ 16)', 'Vive lejos de la sede', 'Empresa con convenio', 'Matrícula temprana', 'Referido'];

  /* ------------------------------ Reglas ------------------------------ */
  function reglas(host) {
    const act = D.DESCUENTOS.filter((d) => d.estado === 'Activo');
    const kpis = [
      ['percent', 'Descuentos activos', act.length, 'Vigentes en el periodo'],
      ['users', 'Alumnos alcanzados', act.reduce((s, d) => s + d.alcance, 0), 'Suma por descuento'],
      ['sparkles', 'Por condiciones', act.filter((d) => d.tipo === 'Por condiciones').length, 'Se generan por regla'],
      ['card', 'Por monto / individual', act.filter((d) => d.tipo === 'Por monto' || d.tipo === 'Individual').length, 'Monto fijo o asignación directa']
    ];
    host.innerHTML = `<section class="grid grid-4">${kpis.map(([ic, t, v, f], i) => `
      <div class="card kpi"><div class="top">${t}<span class="ic tone-${['pink', 'blue', 'violet', 'amber'][i]}">${icon(ic)}</span></div><div class="val">${v}</div><div class="foot">${f}</div></div>`).join('')}</section>
      <div class="filters" style="margin-top:20px"><div class="field"><label for="dt">Tipo</label><select class="select" id="dt"><option value="">Todos</option>${opts(TIPOS)}</select></div></div><div id="tbl"></div>`;
    let tipo = '';
    const filtrar = () => D.DESCUENTOS.filter((d) => !tipo || d.tipo === tipo);
    const table = dataTable(host.querySelector('#tbl'), {
      rows: filtrar(), searchPlaceholder: 'Buscar descuento…', pageSize: 7,
      columns: [
        { field: 'nombre', header: 'Descuento', render: (r) => `<strong>${esc(r.nombre)}</strong><br><small class="muted">${esc(r.codigo)} · ${esc(r.tipo)}</small>` },
        { field: 'valor', header: 'Valor', render: (r) => `<strong>${esc(r.valor)}</strong>` },
        { field: 'condiciones', header: 'Condiciones' },
        { field: 'poblacion', header: 'Población', render: (r) => `<small>${esc(r.poblacion)}</small>` },
        { field: 'alcance', header: 'Alcanza a', render: (r) => `${r.alcance} alumnos` },
        { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }
      ],
      actions: [
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => toast(`Edición de ${r.codigo} (fuera del alcance).`) },
        { key: 'off', icon: 'trash', label: 'Desactivar', danger: true, onClick: (r) => { r.estado = 'Inactivo'; table.setRows(filtrar()); toast('Descuento desactivado.', 'success'); } }
      ]
    });
    host.querySelector('#dt').addEventListener('change', (e) => { tipo = e.target.value; table.setRows(filtrar()); });
    return { table, filtrar };
  }

  /** Alta de descuento: tipo, valor, condiciones y población en árbol (periodo → producto → sede). */
  function nuevo(ctx) {
    modal({
      title: 'Nuevo descuento', saveText: 'Crear descuento', width: '800px',
      body: `<div class="form-grid">
        <div class="field"><label for="n1">Nombre *</label><input class="input" id="n1" name="nombre" required placeholder="Ej. Beca ingreso 2027"></div>
        <div class="field"><label for="n2">Tipo</label><select class="select" id="n2" name="tipo">${opts(TIPOS)}</select></div>
        <div class="field"><label for="n3">Valor *</label><input class="input" id="n3" name="valor" type="number" min="1" required placeholder="10"></div>
        <div class="field"><label for="n4">Unidad</label><select class="select" id="n4" name="unidad"><option>%</option><option>S/ por cuota</option></select></div>
        <div class="field full"><label>Condiciones (se genera la lista de alumnos que las cumplen)</label>
          <div class="chips-check">${CONDICIONES.map((c) => `<label><input type="checkbox" name="cond" value="${esc(c)}"> ${esc(c)}</label>`).join('')}</div></div>
        <div class="field full"><label>Población (árbol)</label>
          <div class="tree">
            <div><strong>Periodo</strong><select class="select" name="periodo">${opts(D.PERIODOS.filter((p) => p.estado !== 'Cerrado').map((p) => p.codigo), '2027-I')}</select></div>
            <div><strong>División</strong><select class="select" name="division">${opts(['Todas', ...D.DIVISIONES])}</select></div>
            <div><strong>Producto</strong><select class="select" name="producto">${opts(['Todos', ...D.PRODUCTOS.filter((p) => p.estado === 'Activo').map((p) => p.codigo)])}</select></div>
            <div><strong>Sede</strong><select class="select" name="sede">${opts(['Todas las sedes', ...D.SEDES.filter((s) => s.estado === 'Activo').map((s) => s.nombre)])}</select></div>
          </div></div>
        <div class="field full"><label for="n5">Excluir alumnos (DNI, separados por coma)</label><input class="input" id="n5" name="excluir" placeholder="Opcional"></div>
        <div class="field full calc-line"><button class="btn btn-outline btn-sm" type="button" id="calcAl"><i data-icon="users"></i> Calcular alumnos alcanzados</button><span id="calcRes" class="muted"></span></div>
      </div>`,
      onSave: (frm) => {
        const v = Object.fromEntries(new FormData(frm));
        const conds = [...frm.querySelectorAll('[name=cond]:checked')].map((c) => c.value);
        const alcance = estimar(frm);
        D.DESCUENTOS.unshift({ codigo: 'DSC-' + String(D.DESCUENTOS.length + 1).padStart(3, '0'), nombre: v.nombre, tipo: v.tipo, valor: v.unidad === '%' ? `${v.valor} %` : `S/ ${v.valor} por cuota`,
          poblacion: `${v.periodo} › ${v.division} › ${v.sede}`, condiciones: conds.join(' · ') || 'Sin condiciones', alcance, vigencia: v.periodo, estado: 'Activo' });
        ctx.refresh();
        toast('Descuento creado. Se generó la lista de alumnos beneficiados.', 'success');
      }
    });
    const frm = document.querySelector('.modal');
    hydrateIcons(frm);
    frm.querySelector('#calcAl').addEventListener('click', () => { frm.querySelector('#calcRes').textContent = `≈ ${estimar(frm)} alumnos cumplen las condiciones.`; });
  }

  /** Estimación de ejemplo: base de la población menos lo que recorta cada filtro. */
  function estimar(frm) {
    let n = frm.querySelector('[name=producto]').value === 'Todos' ? 900 : 260;
    if (frm.querySelector('[name=sede]').value !== 'Todas las sedes') n = Math.round(n * 0.45);
    n = Math.round(n * Math.pow(0.62, frm.querySelectorAll('[name=cond]:checked').length));
    return Math.max(n, 3);
  }

  /* ------------------------------ Simulador ------------------------------ */
  function simulador(host) {
    const pension = 480;
    const cand = [
      { n: 'Beca excelencia', t: 'Por condiciones', pct: 20 },
      { n: 'Convenio empresa', t: 'Por condiciones', pct: 15 },
      { n: 'Descuento solidario', t: 'Por monto', monto: 50 },
      { n: 'Referido', t: 'Referidos', pct: 10 }
    ];
    host.innerHTML = `<div class="grid grid-2-1">
      <div class="card"><div class="card-head"><h4>¿Qué descuento le corresponde?</h4><span class="muted" style="font-size:var(--fs-sm)">Pensión S/ ${pension}</span></div>
        <div class="card-body"><p class="muted" style="margin-top:0">Marca los descuentos que cumple el alumno. Los descuentos por monto se convierten a porcentaje y se aplica <strong>el más conveniente</strong>.</p>
          <div id="sim"></div></div></div>
      <div class="card"><div class="card-head"><h4>Cómo funciona</h4></div><div class="card-body">
        <ol class="how"><li>Cada regla genera su lista de alumnos.</li><li>Los montos fijos se pasan a porcentaje sobre la pensión.</li><li>Si el alumno cumple varias, el sistema elige la de mayor beneficio.</li><li>Las becas individuales (hasta 100 %) se asignan manualmente.</li></ol></div></div></div>`;
    const marcado = new Set(['Beca excelencia', 'Descuento solidario']);
    const pinta = () => {
      const filas = cand.map((c) => ({ ...c, p: c.pct ?? +((c.monto / pension) * 100).toFixed(1) }));
      const mejor = filas.filter((f) => marcado.has(f.n)).reduce((a, b) => (!a || b.p > a.p ? b : a), null);
      host.querySelector('#sim').innerHTML = filas.map((f) => `
        <label class="sim-row ${mejor && mejor.n === f.n ? 'best' : ''}"><input type="checkbox" data-n="${esc(f.n)}" ${marcado.has(f.n) ? 'checked' : ''}>
          <span class="sim-name"><strong>${esc(f.n)}</strong><small>${esc(f.t)}${f.monto ? ` · S/ ${f.monto} por cuota` : ''}</small></span>
          <span class="sim-bar"><span style="width:${Math.min(f.p * 3.5, 100)}%"></span></span><strong class="sim-pct">${f.p} %</strong></label>`).join('')
        + `<div class="sim-result">${mejor ? `Se aplica <strong>${esc(mejor.n)}</strong>: pensión de <strong>S/ ${(pension * (1 - mejor.p / 100)).toFixed(2)}</strong> en lugar de S/ ${pension}.` : 'Sin descuentos marcados: paga la pensión completa.'}</div>`;
    };
    host.addEventListener('change', (e) => { const c = e.target.closest('[data-n]'); if (!c) return; c.checked ? marcado.add(c.dataset.n) : marcado.delete(c.dataset.n); pinta(); });
    pinta();
  }

  /* -------------------------------- Router -------------------------------- */
  const VIEWS = {
    reglas: { title: 'Reglas de descuento', desc: 'Descuentos por condiciones, por monto, individuales y por referidos.', action: 'Nuevo descuento' },
    simulador: { title: 'Simulador', desc: 'Comprueba qué descuento se aplica cuando un alumno cumple varios.', action: null }
  };
  let current = 'reglas', ctx = null;
  function show() {
    const key = VIEWS[location.hash.replace('#', '')] ? location.hash.replace('#', '') : 'reglas';
    const v = VIEWS[key]; current = key;
    document.getElementById('crumb').textContent = v.title;
    document.getElementById('viewTitle').textContent = v.title;
    document.getElementById('viewDesc').textContent = v.desc;
    document.title = `${v.title} · Descuentos · Zegel IPAE`;
    const btn = document.getElementById('newBtn');
    btn.hidden = !v.action;
    const host = document.getElementById('view');
    if (key === 'reglas') { reglas(host); ctx = { refresh: show }; } else simulador(host);
    hydrateIcons(host);
  }
  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    document.getElementById('newBtn').addEventListener('click', () => current === 'reglas' && nuevo(ctx));
    show();
    window.addEventListener('hashchange', show);
  });
})();
