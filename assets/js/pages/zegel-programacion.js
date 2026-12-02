/* ==========================================================================
   zegel-programacion.js — Programación académica (Smart): promociones,
   secciones y horarios. Una promoción = periodo + producto + currículo + ciclo + sede.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons } = window.Icons;
  const { esc, toast, modal, dataTable } = window.UI;
  const { badge, ocupacion, wizard, opts } = window.AdminUI;
  const D = window.ZegelAdmin;

  const VIEWS = {
    promociones: { title: 'Promociones', desc: 'Oferta académica por periodo, producto, ciclo y sede. Desde aquí se abren las secciones y la matrícula.', action: 'Nueva promoción' },
    secciones: { title: 'Secciones', desc: 'Grupos de estudiantes de cada promoción, con su turno, aula y cupo.', action: 'Nueva sección' },
    horarios: { title: 'Horarios', desc: 'Horario semanal que se asigna a cada sección por ciclo.', action: null }
  };

  /* ------------------------------ Promociones ------------------------------ */
  function promociones(host) {
    const f = { periodo: '', producto: '', estado: '' };
    host.innerHTML = `
      <div class="filters">
        <div class="field"><label for="fp">Periodo</label><select class="select" id="fp"><option value="">Todos</option>${opts(D.PERIODOS.map((p) => p.codigo))}</select></div>
        <div class="field"><label for="fpr">Producto</label><select class="select" id="fpr"><option value="">Todos</option>${opts(D.PRODUCTOS.map((p) => p.codigo))}</select></div>
        <div class="field"><label for="fe">Estado</label><select class="select" id="fe"><option value="">Todos</option>${opts(['Borrador', 'Abierta', 'En curso', 'Cerrada'])}</select></div>
      </div><div id="tbl"></div>`;
    const filtrar = () => D.PROMOCIONES.filter((r) => (!f.periodo || r.periodo === f.periodo) && (!f.producto || r.producto === f.producto) && (!f.estado || r.estado === f.estado));
    const table = dataTable(host.querySelector('#tbl'), {
      rows: filtrar(), searchPlaceholder: 'Buscar promoción, sede…', pageSize: 7,
      columns: [
        { field: 'codigo', header: 'Promoción', render: (r) => `<strong>${esc(r.codigo)}</strong><br><small class="muted">Currículo ${esc(r.curriculo)}</small>` },
        { field: 'periodo', header: 'Periodo' },
        { field: 'ciclo', header: 'Ciclo' },
        { field: 'sede', header: 'Sede' },
        { field: 'secciones', header: 'Secciones' },
        { field: 'matriculados', header: 'Ocupación', render: (r) => ocupacion(r.matriculados, r.cupo) },
        { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }
      ],
      actions: [
        { key: 'crono', icon: 'calendar', label: 'Cronograma', onClick: cronograma },
        { key: 'clonar', icon: 'copy', label: 'Clonar a otro periodo', onClick: (r) => clonar(r, table, filtrar) },
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => toast(`Edición de ${r.codigo} (fuera del alcance de esta propuesta).`) }
      ]
    });
    ['fp', 'fpr', 'fe'].forEach((id, k) => host.querySelector('#' + id).addEventListener('change', (e) => { f[['periodo', 'producto', 'estado'][k]] = e.target.value; table.setRows(filtrar()); }));
    return table;
  }

  function cronograma(r) {
    const base = r.periodo === '2027-I' ? D.PERIODOS[0] : D.PERIODOS[1];
    modal({
      title: `Cronograma · ${r.codigo}`, width: '620px',
      body: `<p class="muted" style="margin-top:0">Hitos del periodo ${esc(r.periodo)}. Se heredan del periodo y pueden ajustarse por promoción.</p>
        <ol class="timeline-mini">${D.CRONOGRAMA.map(([t, d], i) => `<li><span>${i + 1}</span><div><strong>${esc(t)}</strong><small>${esc(d)}</small></div></li>`).join('')}</ol>
        <p class="muted" style="margin-bottom:0">Matrícula: <strong>${esc(base.matricula)}</strong> · Clases: <strong>${esc(base.inicio)} – ${esc(base.fin)}</strong></p>`
    });
  }

  function clonar(r, table, filtrar) {
    modal({
      title: `Clonar promoción ${r.codigo}`, saveText: 'Clonar promoción',
      body: `<p class="muted" style="margin-top:0">Copia la promoción con sus secciones, cupos y horarios. Queda en <strong>Borrador</strong> para revisarla antes de abrir la matrícula.</p>
        <div class="form-grid">
          <div class="field"><label for="cp">Periodo destino</label><select class="select" id="cp" name="periodo">${opts(D.PERIODOS.filter((p) => p.estado !== 'Cerrado').map((p) => p.codigo), '2027-I')}</select></div>
          <div class="field"><label for="cs">Sede</label><select class="select" id="cs" name="sede">${opts(D.SEDES.filter((s) => s.estado === 'Activo').map((s) => s.nombre), r.sede)}</select></div>
          <div class="field full"><label class="check"><input type="checkbox" name="sec" checked> Copiar secciones y cupos</label></div>
          <div class="field full"><label class="check"><input type="checkbox" name="hor" checked> Copiar horarios</label></div>
        </div>`,
      onSave: (frm) => {
        const v = Object.fromEntries(new FormData(frm));
        const cod = r.codigo.replace(/-\d{4}(I|II)-/, `-${v.periodo.replace('-', '')}-`);
        D.PROMOCIONES.unshift({ ...r, codigo: cod, periodo: v.periodo, sede: v.sede, matriculados: 0, secciones: v.sec ? r.secciones : 0, cupo: v.sec ? r.cupo : 0, estado: 'Borrador' });
        table.setRows(filtrar());
        toast(`Promoción ${cod} creada en borrador.`, 'success');
      }
    });
  }

  /** Asistente de nueva promoción (4 pasos, como el flujo de Smart). */
  function nuevaPromocion(table, filtrar) {
    wizard({
      title: 'Nueva promoción', finishText: 'Crear promoción',
      steps: [
        { label: 'Producto', html: (d) => `<div class="form-grid">
            <div class="field"><label for="w1">Producto</label><select class="select" id="w1" name="producto">${opts(D.PRODUCTOS.filter((p) => p.estado === 'Activo').map((p) => `${p.codigo} · ${p.nombre}`), d.productoTxt)}</select></div>
            <div class="field"><label>Currículo vigente</label><input class="input" value="Se toma el currículo vigente del producto" disabled></div></div>
            <p class="muted">Un producto pertenece a una sola división y tiene un único currículo vigente.</p>`,
          read: (f, d) => { d.productoTxt = f.producto.value; d.producto = f.producto.value.split(' · ')[0]; } },
        { label: 'Periodo y sede', html: (d) => `<div class="form-grid">
            <div class="field"><label for="w2">Periodo</label><select class="select" id="w2" name="periodo">${opts(D.PERIODOS.filter((p) => p.estado !== 'Cerrado').map((p) => p.codigo), d.periodo || '2027-I')}</select></div>
            <div class="field"><label for="w3">Ciclo</label><select class="select" id="w3" name="ciclo">${opts(['I', 'II', 'III', 'IV', 'V', 'VI'], d.ciclo)}</select></div>
            <div class="field full"><label for="w4">Sede</label><select class="select" id="w4" name="sede">${opts(D.SEDES.filter((s) => s.estado === 'Activo').map((s) => s.nombre), d.sede)}</select></div></div>`,
          read: (f, d) => { d.periodo = f.periodo.value; d.ciclo = f.ciclo.value; d.sede = f.sede.value; } },
        { label: 'Secciones', html: (d) => `<div class="form-grid">
            <div class="field"><label for="w5">N.º de secciones</label><input class="input" id="w5" name="secs" type="number" min="1" max="12" value="${d.secs || 3}" required></div>
            <div class="field"><label for="w6">Cupo por sección</label><input class="input" id="w6" name="cupo" type="number" min="10" max="60" value="${d.cupoSec || 40}" required></div>
            <div class="field full"><label for="w7">Turnos</label><select class="select" id="w7" name="turno"><option>Mañana y noche</option><option>Solo mañana</option><option>Solo tarde</option><option>Mañana, tarde y noche</option></select></div></div>`,
          read: (f, d) => { d.secs = +f.secs.value; d.cupoSec = +f.cupo.value; d.turno = f.turno.value; } },
        { label: 'Revisión', html: (d) => `<div class="wz-summary"><div><span>Producto</span><strong>${esc(d.productoTxt)}</strong></div><div><span>Periodo · ciclo</span><strong>${esc(d.periodo)} · ${esc(d.ciclo)}</strong></div>
            <div><span>Sede</span><strong>${esc(d.sede)}</strong></div><div><span>Secciones</span><strong>${d.secs} × ${d.cupoSec} cupos = ${d.secs * d.cupoSec}</strong></div></div>
            <p class="muted">Se creará en estado <strong>Borrador</strong>. Después podrás generar horarios y abrir la matrícula.</p>`}
      ],
      onFinish: (d) => {
        const sedeCod = D.SEDES.find((s) => s.nombre === d.sede)?.codigo || 'VIR';
        const cod = `${d.producto}-${d.periodo.replace('-', '')}-${sedeCod}-${d.ciclo}`;
        D.PROMOCIONES.unshift({ codigo: cod, periodo: d.periodo, producto: d.producto, curriculo: 'vigente', ciclo: d.ciclo, sede: d.sede, secciones: d.secs, cupo: d.secs * d.cupoSec, matriculados: 0, estado: 'Borrador' });
        table.setRows(filtrar());
        toast(`Promoción ${cod} creada en borrador.`, 'success');
      }
    });
  }

  /* ------------------------------- Secciones ------------------------------- */
  function secciones(host) {
    dataTable(host, {
      rows: D.SECCIONES, searchPlaceholder: 'Buscar sección, tutor…', pageSize: 8,
      columns: [
        { field: 'codigo', header: 'Sección', render: (r) => `<strong>${esc(r.codigo)}</strong>` },
        { field: 'promocion', header: 'Promoción' },
        { field: 'turno', header: 'Turno' },
        { field: 'aula', header: 'Aula' },
        { field: 'tutor', header: 'Tutor' },
        { field: 'matriculados', header: 'Ocupación', render: (r) => ocupacion(r.matriculados, r.cupo) }
      ],
      actions: [
        { key: 'hor', icon: 'clock', label: 'Ver horario', onClick: (r) => { location.hash = '#horarios'; sessionStorage.setItem('zadm_sec', r.codigo); } },
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => toast(`Edición de ${r.codigo} (fuera del alcance).`) }
      ]
    });
  }

  /* ------------------------------- Horarios -------------------------------- */
  function horarios(host) {
    const conHorario = D.SECCIONES.filter((s) => D.HORARIO[s.codigo]);
    let sel = sessionStorage.getItem('zadm_sec');
    if (!D.HORARIO[sel]) sel = conHorario[0].codigo;
    const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const pinta = () => {
      const bl = D.HORARIO[sel];
      host.querySelector('#hgrid').innerHTML = dias.map((d, i) => `
        <div class="hday"><h5>${d}</h5>${bl.filter((b) => b.d === i).map((b) => `
          <div class="hblock"><strong>${esc(b.c)}</strong><span>${b.h} – ${b.f}</span><small>${esc(b.a)}</small></div>`).join('') || '<div class="hfree">Libre</div>'}</div>`).join('');
    };
    host.innerHTML = `
      <div class="filters"><div class="field" style="min-width:260px"><label for="hs">Sección</label>
        <select class="select" id="hs">${conHorario.map((s) => `<option value="${s.codigo}" ${s.codigo === sel ? 'selected' : ''}>${s.codigo} · ${s.turno.split(' ')[0]}</option>`).join('')}</select></div>
        <button class="btn btn-outline" type="button" id="hgen"><i data-icon="layers"></i> Generar desde plantilla</button></div>
      <div class="card"><div class="card-body"><div class="hgrid" id="hgrid"></div></div></div>
      <p class="muted" style="margin-top:12px">Solo se muestran las secciones que ya tienen horario asignado. El horario se define por sección y ciclo, y de él salen las sesiones de clase.</p>`;
    hydrateIcons(host);
    pinta();
    host.querySelector('#hs').addEventListener('change', (e) => { sel = e.target.value; pinta(); });
    host.querySelector('#hgen').addEventListener('click', () => toast('Horario generado desde la plantilla del ciclo.', 'success'));
  }

  /* -------------------------------- Router --------------------------------- */
  let table = null;
  function show() {
    const key = VIEWS[location.hash.replace('#', '')] ? location.hash.replace('#', '') : 'promociones';
    const v = VIEWS[key];
    document.getElementById('crumb').textContent = v.title;
    document.getElementById('viewTitle').textContent = v.title;
    document.getElementById('viewDesc').textContent = v.desc;
    document.title = `${v.title} · Programación · Zegel IPAE`;
    const btn = document.getElementById('newBtn');
    btn.hidden = !v.action;
    if (v.action) btn.querySelector('span').textContent = v.action;
    const host = document.getElementById('view');
    table = null;
    if (key === 'promociones') table = promociones(host);
    else if (key === 'secciones') secciones(host);
    else horarios(host);
    current = key;
  }
  let current = 'promociones';

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    document.getElementById('newBtn').addEventListener('click', () => {
      if (current === 'promociones') nuevaPromocion(table, () => D.PROMOCIONES.filter(() => true));
      else toast('Alta de sección (fuera del alcance de esta propuesta).');
    });
    show();
    window.addEventListener('hashchange', show);
  });
})();
