/* ==========================================================================
   zegel-config.js — Configuración de Zegel (administrador): productos y divisiones,
   currículos (malla con prerrequisitos) y periodos/sedes. Un motor genérico para las tablas.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons } = window.Icons;
  const { esc, toast, modal, dataTable } = window.UI;
  const { badge, opts } = window.AdminUI;
  const D = window.ZegelAdmin;

  const MANT = {
    productos: {
      title: 'Productos y divisiones', single: 'producto', nuevo: 'Nuevo producto', rows: D.PRODUCTOS,
      desc: 'Cada producto pertenece a una sola división y tiene un currículo vigente. La certificación progresiva entrega constancias por ciclos.',
      fields: [
        { name: 'codigo', label: 'Código', required: true },
        { name: 'nombre', label: 'Producto', required: true, full: true },
        { name: 'division', label: 'División', options: D.DIVISIONES },
        { name: 'curriculo', label: 'Currículo vigente' },
        { name: 'duracion', label: 'Duración' },
        { name: 'modalidad', label: 'Modalidad', options: ['Presencial', 'Virtual', 'Semipresencial', 'Presencial / Virtual'] },
        { name: 'certificacion', label: 'Certificación progresiva', options: ['Sí', 'No'] },
        { name: 'estado', label: 'Estado', options: ['Activo', 'Inactivo'] }
      ]
    },
    periodos: {
      title: 'Periodos y sedes', single: 'periodo', nuevo: 'Nuevo periodo', rows: D.PERIODOS,
      desc: 'Calendario de periodos con sus fechas de matrícula, y locales donde se dictan los productos.',
      fields: [
        { name: 'codigo', label: 'Código', required: true }, { name: 'estado', label: 'Estado', options: ['Programado', 'En curso', 'Cerrado'] },
        { name: 'inicio', label: 'Inicio de clases', required: true }, { name: 'fin', label: 'Fin de clases', required: true },
        { name: 'matricula', label: 'Rango de matrícula', full: true }
      ]
    },
    sedes: {
      title: 'Periodos y sedes', single: 'sede', nuevo: 'Nueva sede', rows: D.SEDES,
      fields: [
        { name: 'codigo', label: 'Código', required: true }, { name: 'nombre', label: 'Nombre de la sede', required: true },
        { name: 'distrito', label: 'Distrito / ciudad' }, { name: 'aulas', label: 'N.º de aulas', type: 'number' }, { name: 'estado', label: 'Estado', options: ['Activo', 'Inactivo'] }
      ]
    }
  };

  const columnsFor = (m) => m.fields.map((f) => ({
    field: f.name, header: f.label,
    render: f.name === 'estado' ? (r) => badge(r.estado) : f.name === 'codigo' ? (r) => `<strong>${esc(r.codigo)}</strong>` : undefined
  }));

  function form(m, table, row) {
    const v = row || {};
    modal({
      title: row ? `Editar ${m.single}` : m.nuevo, saveText: row ? 'Guardar cambios' : 'Crear',
      body: `<div class="form-grid">${m.fields.map((f) => `
        <div class="field ${f.full ? 'full' : ''}"><label for="m-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
          ${f.options ? `<select class="select" id="m-${f.name}" name="${f.name}">${opts(f.options, v[f.name])}</select>`
            : `<input class="input" id="m-${f.name}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v[f.name] ?? '')}" ${f.required ? 'required' : ''}>`}</div>`).join('')}</div>`,
      onSave: (frm) => {
        const data = Object.fromEntries(new FormData(frm));
        if (row) Object.assign(row, data); else m.rows.unshift(data);
        table.setRows(m.rows);
        toast(row ? 'Registro actualizado.' : 'Registro creado.', 'success');
      }
    });
  }

  /* ------------------------ Currículos (malla visual) ------------------------ */
  function curriculos(host) {
    const M = D.MALLA_DSI, byCode = Object.fromEntries(M.map((c) => [c.codigo, c]));
    const ciclos = [1, 2, 3, 4, 5, 6];
    let sel = null;
    host.innerHTML = `
      <div class="filters">
        <div class="field" style="min-width:300px"><label for="cp">Producto</label>
          <select class="select" id="cp">${D.PRODUCTOS.filter((p) => p.division === 'Carreras' && p.estado === 'Activo').map((p) => `<option value="${p.codigo}">${p.codigo} · ${esc(p.nombre)}</option>`).join('')}</select></div>
        <div class="cur-meta"><span class="badge success">Currículo 2025 v2 · vigente</span><span class="muted">${M.length} cursos · ${M.reduce((s, c) => s + c.creditos, 0)} créditos · 6 ciclos</span></div>
      </div>
      <div id="vacio" class="empty" hidden><strong>Malla no cargada</strong><p class="muted">En esta propuesta solo está detallado el currículo de Desarrollo de sistemas de información.</p></div>
      <div id="malla" class="malla-cur">${ciclos.map((n) => `
        <div class="cur-col"><h5>Ciclo ${'I II III IV V VI'.split(' ')[n - 1]}</h5>
          ${M.filter((c) => c.ciclo === n).map((c) => `<button type="button" class="cur-course" data-c="${c.codigo}"><small>${c.codigo}</small><strong>${esc(c.nombre)}</strong><em>${c.creditos} créditos</em></button>`).join('')}
          ${D.CERTIFICACIONES[n] ? `<div class="cur-cert">${'<span></span>'}Certifica: ${esc(D.CERTIFICACIONES[n])}</div>` : ''}</div>`).join('')}</div>
      <div class="card cur-detail" id="det"><div class="card-body muted">Selecciona un curso para ver sus prerrequisitos y de qué cursos es requisito.</div></div>`;

    const pinta = () => {
      const req = sel ? byCode[sel].req : [], dep = sel ? M.filter((c) => c.req.includes(sel)).map((c) => c.codigo) : [];
      host.querySelectorAll('.cur-course').forEach((b) => {
        const c = b.dataset.c;
        b.classList.toggle('sel', c === sel); b.classList.toggle('pre', req.includes(c)); b.classList.toggle('dep', dep.includes(c));
        b.classList.toggle('dim', !!sel && c !== sel && !req.includes(c) && !dep.includes(c));
      });
      const c = sel && byCode[sel];
      host.querySelector('#det').innerHTML = c ? `<div class="card-body"><div class="cur-det-head"><div><small class="muted">${c.codigo} · Ciclo ${c.ciclo}</small><h4 style="margin:2px 0 0">${esc(c.nombre)}</h4></div>
          <button class="btn btn-outline btn-sm" type="button" id="ed">Editar curso</button></div>
        <div class="grid grid-3" style="margin-top:14px"><div><span class="muted">Créditos</span><br><strong>${c.creditos}</strong> · ${c.creditos * 16} horas</div>
          <div><span class="muted">Prerrequisitos</span><br>${req.length ? req.map((x) => `<span class="badge info">${x}</span>`).join(' ') : '<span class="muted">Ninguno</span>'}</div>
          <div><span class="muted">Es requisito de</span><br>${dep.length ? dep.map((x) => `<span class="badge brand">${x}</span>`).join(' ') : '<span class="muted">Ningún curso</span>'}</div></div></div>`
        : '<div class="card-body muted">Selecciona un curso para ver sus prerrequisitos y de qué cursos es requisito.</div>';
      host.querySelector('#ed')?.addEventListener('click', () => toast('Edición de curso (fuera del alcance de esta propuesta).'));
    };
    host.querySelector('#malla').addEventListener('click', (e) => { const b = e.target.closest('.cur-course'); if (!b) return; sel = sel === b.dataset.c ? null : b.dataset.c; pinta(); });
    host.querySelector('#cp').addEventListener('change', (e) => {
      const ok = e.target.value === 'DSI';
      host.querySelector('#malla').hidden = !ok; host.querySelector('#det').hidden = !ok; host.querySelector('#vacio').hidden = ok;
    });
  }

  /* ---------------------------------- Router ---------------------------------- */
  let current = null, sub = 'periodos';
  function tabla(host, key) {
    const m = MANT[key];
    const table = dataTable(host, {
      rows: m.rows, searchPlaceholder: `Buscar ${m.single}`, columns: columnsFor(m),
      actions: [
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => form(m, table, r) },
        { key: 'del', icon: 'trash', label: 'Desactivar', danger: true, onClick: (r) => { r.estado = r.estado === 'Programado' || r.estado === 'En curso' ? 'Cerrado' : 'Inactivo'; table.refresh(); toast('Registro desactivado.', 'success'); } }
      ]
    });
    current = { m, table };
  }

  function show() {
    const h = location.hash.replace('#', '');
    const key = ['productos', 'curriculos', 'periodos'].includes(h) ? h : 'productos';
    const titles = { productos: MANT.productos, periodos: MANT.periodos, curriculos: { title: 'Currículos (malla)', desc: 'Cursos por ciclo con sus prerrequisitos. Cada producto tiene un solo currículo vigente.', nuevo: 'Nueva versión' } };
    const m = titles[key];
    document.getElementById('crumb').textContent = m.title;
    document.getElementById('viewTitle').textContent = m.title;
    document.getElementById('viewDesc').textContent = m.desc;
    document.title = `${m.title} · Configuración · Zegel IPAE`;
    const newBtn = document.getElementById('newBtn');
    newBtn.querySelector('span').textContent = key === 'periodos' ? (sub === 'sedes' ? 'Nueva sede' : 'Nuevo periodo') : m.nuevo;
    const host = document.getElementById('view');
    current = null;
    if (key === 'curriculos') { curriculos(host); return; }
    if (key === 'productos') { tabla(host, 'productos'); return; }
    host.innerHTML = `<div class="tabs" style="margin-bottom:16px"><button class="tab ${sub === 'periodos' ? 'active' : ''}" type="button" data-s="periodos">Periodos académicos</button>
      <button class="tab ${sub === 'sedes' ? 'active' : ''}" type="button" data-s="sedes">Sedes</button></div><div id="sub"></div>`;
    host.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { sub = b.dataset.s; show(); }));
    tabla(host.querySelector('#sub'), sub);
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    document.getElementById('newBtn').addEventListener('click', () => (current ? form(current.m, current.table) : toast('Nueva versión del currículo (fuera del alcance de esta propuesta).')));
    show();
    window.addEventListener('hashchange', show);
  });
})();
