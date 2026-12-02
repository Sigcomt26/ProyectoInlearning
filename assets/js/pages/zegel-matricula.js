/* ==========================================================================
   zegel-matricula.js — Matrícula (Smart): prematrícula → matrícula y trámites
   académicos (cambio de sección, traslado de sede, retiro, reingreso).
   Regla: un alumno pasa de PREINSCRITO a MATRICULADO cuando paga y presenta documentos.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { esc, toast, modal, dataTable } = window.UI;
  const { badge, wizard, opts } = window.AdminUI;
  const D = window.ZegelAdmin;

  const PRECIO = { matricula: 350, pension: 480, cuotas: 5 };
  const money = (n) => 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /** Descuentos aplicables al alumno y cuál conviene más (se evalúa como % de la pensión). */
  function descuentosAplicables(c) {
    const lista = [];
    if (c.tipo === 'Nuevo') lista.push({ n: 'Matrícula temprana', p: 10 });
    if (c.promedio) lista.push({ n: 'Beca excelencia', p: 20 });
    if (c.empresa) lista.push({ n: 'Convenio empresa', p: 15 });
    if (c.referido) lista.push({ n: 'Referido', p: 10 });
    if (c.lejos) lista.push({ n: 'Descuento solidario (S/ 50 por cuota)', p: +((50 / PRECIO.pension) * 100).toFixed(1) });
    const mejor = lista.reduce((a, b) => (!a || b.p > a.p ? b : a), null);
    return { lista, mejor };
  }

  /* ------------------------------- Bandeja -------------------------------- */
  function bandeja(host) {
    const M = D.MATRICULAS;
    const cuenta = (f) => M.filter(f).length;
    const kpis = [
      ['hourglass', 'Preinscritos', cuenta((r) => r.estado === 'Preinscrito'), 'Esperan pago o documentos'],
      ['clipboard-check', 'Matriculados', cuenta((r) => r.estado === 'Matriculado'), 'Pago y documentos completos'],
      ['wallet', 'Pago pendiente', cuenta((r) => r.pago === 'Pendiente' && r.estado !== 'Retirado'), 'Sin pago registrado'],
      ['file', 'Documentos incompletos', cuenta((r) => r.docs !== 'Completos' && r.estado !== 'Retirado'), 'Falta presentar documentos']
    ];
    host.innerHTML = `
      <section class="grid grid-4" id="mk">${kpis.map(([ic, t, v, f], i) => `
        <div class="card kpi"><div class="top">${t}<span class="ic tone-${['amber', 'green', 'pink', 'blue'][i]}">${icon(ic)}</span></div><div class="val">${v}</div><div class="foot">${f}</div></div>`).join('')}</section>
      <div class="filters" style="margin-top:20px">
        <div class="field"><label for="mp">Producto</label><select class="select" id="mp"><option value="">Todos</option>${opts(D.PRODUCTOS.filter((p) => p.estado === 'Activo').map((p) => p.codigo))}</select></div>
        <div class="field"><label for="mt">Tipo</label><select class="select" id="mt"><option value="">Todos</option><option>Nuevo</option><option>Secuencial</option></select></div>
        <div class="field"><label for="me">Estado</label><select class="select" id="me"><option value="">Todos</option>${opts(['Preinscrito', 'Matriculado', 'Retirado'])}</select></div>
      </div><div id="tbl"></div>`;
    const f = { producto: '', tipo: '', estado: '' };
    const filtrar = () => M.filter((r) => (!f.producto || r.producto === f.producto) && (!f.tipo || r.tipo === f.tipo) && (!f.estado || r.estado === f.estado));
    const table = dataTable(host.querySelector('#tbl'), {
      rows: filtrar(), searchPlaceholder: 'Buscar alumno, DNI, promoción…', pageSize: 6,
      columns: [
        { field: 'alumno', header: 'Alumno', render: (r) => `<strong>${esc(r.alumno)}</strong><br><small class="muted">DNI ${esc(r.dni)}</small>` },
        { field: 'promocion', header: 'Promoción · sección', render: (r) => `${esc(r.promocion)}<br><small class="muted">Sección ${esc(r.seccion)}</small>` },
        { field: 'tipo', header: 'Tipo' },
        { field: 'descuento', header: 'Descuento' },
        { field: 'pago', header: 'Pago', render: (r) => badge(r.pago) },
        { field: 'docs', header: 'Documentos', render: (r) => badge(r.docs) },
        { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }
      ],
      actions: [
        { key: 'ok', icon: 'check', label: 'Matricular', onClick: (r) => matricular(r, table, filtrar, host) },
        { key: 'tr', icon: 'shuffle', label: 'Registrar trámite', onClick: (r) => nuevoTramite(r.alumno) },
        { key: 'ver', icon: 'eye', label: 'Ver ficha', onClick: ficha }
      ]
    });
    ['mp', 'mt', 'me'].forEach((id, k) => host.querySelector('#' + id).addEventListener('change', (e) => { f[['producto', 'tipo', 'estado'][k]] = e.target.value; table.setRows(filtrar()); }));
    return { table, filtrar };
  }

  /** Regla de negocio: matricula solo si pagó y presentó todos los documentos. */
  function matricular(r, table, filtrar, host) {
    if (r.estado === 'Matriculado') return toast(`${r.alumno} ya está matriculado.`);
    if (r.estado === 'Retirado') return toast('El alumno está retirado. Registra un reingreso.', 'error');
    const falta = [];
    if (r.pago !== 'Pagado') falta.push('el pago de la matrícula');
    if (r.docs !== 'Completos') falta.push(`los documentos (${r.docs.toLowerCase()})`);
    if (falta.length) return toast(`No se puede matricular: falta ${falta.join(' y ')}.`, 'error');
    r.estado = 'Matriculado';
    table.setRows(filtrar());
    toast(`${r.alumno} matriculado. Se envió la ficha de matrícula por correo.`, 'success');
  }

  function ficha(r) {
    modal({
      title: 'Ficha de matrícula', width: '560px',
      body: `<div class="wz-summary"><div><span>Alumno</span><strong>${esc(r.alumno)}</strong></div><div><span>DNI</span><strong>${esc(r.dni)}</strong></div>
        <div><span>Promoción</span><strong>${esc(r.promocion)}</strong></div><div><span>Sección</span><strong>${esc(r.seccion)}</strong></div>
        <div><span>Tipo</span><strong>${esc(r.tipo)}</strong></div><div><span>Descuento</span><strong>${esc(r.descuento)}</strong></div>
        <div><span>Pago</span>${badge(r.pago)}</div><div><span>Documentos</span>${badge(r.docs)}</div></div>
        <p class="muted" style="margin-bottom:0">Estado: ${badge(r.estado)} · Matricula cuando paga y presenta documentos.</p>`
    });
  }

  /** Asistente de prematrícula en 4 pasos (nuevo o secuencial). */
  function nuevaPrematricula(ctx) {
    const abiertas = D.PROMOCIONES.filter((p) => p.estado !== 'Borrador' && p.estado !== 'Cerrada');
    wizard({
      title: 'Nueva prematrícula', finishText: 'Registrar prematrícula',
      steps: [
        { label: 'Alumno', html: (d) => `<div class="form-grid">
            <div class="field full"><label>Tipo de alumno</label>
              <div class="seg"><label><input type="radio" name="tipo" value="Nuevo" ${d.tipo !== 'Secuencial' ? 'checked' : ''}> Alumno nuevo</label>
              <label><input type="radio" name="tipo" value="Secuencial" ${d.tipo === 'Secuencial' ? 'checked' : ''}> Matrícula secuencial (pasa de ciclo)</label></div></div>
            <div class="field"><label for="a1">Nombres y apellidos *</label><input class="input" id="a1" name="alumno" value="${esc(d.alumno || '')}" required placeholder="Ej. Ana Torres Vega"></div>
            <div class="field"><label for="a2">DNI *</label><input class="input" id="a2" name="dni" inputmode="numeric" maxlength="8" value="${esc(d.dni || '')}" required placeholder="8 dígitos"></div></div>
            <p class="muted">Los alumnos nuevos llegan desde el CRM (leads); los secuenciales se buscan por DNI y se valida que aprobaron el ciclo anterior.</p>`,
          read: (f, d) => { d.tipo = f.tipo.value; d.alumno = f.alumno.value; d.dni = f.dni.value;
            if (!/^\d{8}$/.test(d.dni)) { toast('El DNI debe tener 8 dígitos.', 'error'); return false; } } },
        { label: 'Promoción', html: (d) => `<div class="form-grid">
            <div class="field full"><label for="b1">Promoción</label><select class="select" id="b1" name="promocion">${opts(abiertas.map((p) => `${p.codigo} · ${p.sede}`), d.promocionTxt)}</select></div>
            <div class="field"><label for="b2">Sección</label><select class="select" id="b2" name="seccion">${opts(['A', 'B', 'C', 'D'], d.seccion)}</select></div>
            <div class="field"><label>Turno</label><input class="input" value="Según la sección elegida" disabled></div></div>`,
          read: (f, d) => { d.promocionTxt = f.promocion.value; d.promocion = f.promocion.value.split(' · ')[0]; d.seccion = f.seccion.value; } },
        { label: 'Descuentos y pago', html: (d) => {
            const r = descuentosAplicables(d);
            return `<div class="form-grid"><div class="field full"><label>Condiciones del alumno</label>
              <div class="chips-check"><label><input type="checkbox" name="promedio" ${d.promedio ? 'checked' : ''}> Promedio ≥ 16</label><label><input type="checkbox" name="empresa" ${d.empresa ? 'checked' : ''}> Empresa con convenio</label>
              <label><input type="checkbox" name="referido" ${d.referido ? 'checked' : ''}> Referido</label><label><input type="checkbox" name="lejos" ${d.lejos ? 'checked' : ''}> Vive lejos de la sede</label></div></div></div>
              <div class="desc-box">${r.lista.length ? r.lista.map((x) => `<div class="${x === r.mejor ? 'best' : ''}"><span>${esc(x.n)}</span><strong>${x.p} %</strong>${x === r.mejor ? '<em>Se aplica el más conveniente</em>' : ''}</div>`).join('') : '<p class="muted" style="margin:0">Sin descuentos aplicables.</p>'}</div>
              <p class="muted">Pulsa <strong>Siguiente</strong> para recalcular y ver el resumen.</p>`; },
          read: (f, d) => { const antes = JSON.stringify([d.promedio, d.empresa, d.referido, d.lejos]);
            d.promedio = f.promedio.checked; d.empresa = f.empresa.checked; d.referido = f.referido.checked; d.lejos = f.lejos.checked;
            if (!d.visto || antes !== JSON.stringify([d.promedio, d.empresa, d.referido, d.lejos])) { d.visto = true; return 'repaint'; } } },
        { label: 'Resumen', html: (d) => {
            const { mejor } = descuentosAplicables(d);
            const pct = mejor ? mejor.p : 0;
            const pension = PRECIO.pension * (1 - pct / 100);
            const total = PRECIO.matricula + pension * PRECIO.cuotas;
            d.descTxt = mejor ? `${mejor.n} ${mejor.p}%` : '—';
            return `<div class="wz-summary"><div><span>Alumno</span><strong>${esc(d.alumno)} · ${esc(d.tipo)}</strong></div><div><span>Promoción · sección</span><strong>${esc(d.promocion)} · ${esc(d.seccion)}</strong></div>
              <div><span>Descuento aplicado</span><strong>${esc(d.descTxt)}</strong></div><div><span>Matrícula</span><strong>${money(PRECIO.matricula)}</strong></div>
              <div><span>Pensión (${PRECIO.cuotas} cuotas)</span><strong>${money(pension)} c/u</strong></div><div><span>Total del ciclo</span><strong>${money(total)}</strong></div></div>
              <p class="muted">Quedará como <strong>Preinscrito</strong> hasta que registre el pago y presente sus documentos.</p>`; } }
      ],
      onFinish: (d) => {
        D.MATRICULAS.unshift({ id: Date.now(), alumno: d.alumno, dni: d.dni, producto: d.promocion.split('-')[0], promocion: d.promocion, seccion: d.seccion, tipo: d.tipo, descuento: d.descTxt, pago: 'Pendiente', docs: 'Faltan 3', estado: 'Preinscrito' });
        ctx.refresh();
        toast(`Prematrícula de ${d.alumno} registrada.`, 'success');
      }
    });
  }


  /** Carga hábil: pre-inscripción masiva de alumnos que ya cursaron un ciclo (Smart). */
  function cargaHabil(ctx) {
    const CANT = { DSI: 312, CON: 280, ADM: 246, MKT: 158, LOG: 96 };
    wizard({
      title: 'Carga hábil · matrícula secuencial', finishText: 'Aceptar resultado',
      steps: [
        { label: 'Criterios', html: () => `<div class="form-grid">
            <div class="field"><label for="c1">División</label><select class="select" id="c1" name="div">${opts(['Carreras', 'Extensión'])}</select></div>
            <div class="field"><label for="c2">Programa</label><select class="select" id="c2" name="prog">${opts(['Carrera profesional', 'Carrera técnica'])}</select></div>
            <div class="field"><label>Periodo</label><input class="input" value="2027-I (automático)" disabled></div>
            <div class="field"><label for="c3">Criterio</label><select class="select" id="c3" name="crit">${opts(['Alumnos que aprobaron el ciclo', 'Alumnos con cursos jalados', 'Todos los alumnos activos'])}</select></div></div>
            <p class="muted">El sistema identifica la promoción que le corresponde a cada alumno y lo pre-inscribe en ella.</p>` },
        { label: 'Productos', html: (d) => `<div class="chips-check">${Object.keys(CANT).map((k) => `<label><input type="checkbox" name="prod" value="${k}" ${(d.prods || Object.keys(CANT)).includes(k) ? 'checked' : ''}> ${k} · ${esc(D.PRODUCTOS.find((p) => p.codigo === k).nombre)}</label>`).join('')}</div>`,
          read: (f, d) => { d.prods = [...f.querySelectorAll('[name=prod]:checked')].map((c) => c.value); if (!d.prods.length) { toast('Selecciona al menos un producto.', 'error'); return false; } } },
        { label: 'Alumnos', html: (d) => { const tot = d.prods.reduce((n, k) => n + CANT[k], 0);
            return `<div class="wz-summary">${d.prods.map((k) => `<div><span>${k}</span><strong>${CANT[k]} alumnos</strong></div>`).join('')}</div>
              <p><strong>${tot} alumnos</strong> serán pre-inscritos en su promoción del ciclo siguiente. Al continuar se ejecuta el proceso.</p>`; } },
        { label: 'Resultado', html: (d) => { const tot = d.prods.reduce((n, k) => n + CANT[k], 0), ko = Math.round(tot * 0.04);
            d.ok = tot - ko;
            return `<div class="wz-summary"><div><span>Procesados correctamente (OK)</span><strong style="color:var(--success-text)">${tot - ko}</strong></div><div><span>Con observación (KO)</span><strong style="color:var(--error)">${ko}</strong></div></div>
              <div class="desc-box"><div><span>Deuda castigada · bloqueado</span><strong>${Math.round(ko * 0.4)}</strong></div><div><span>Documentos de matrícula pendientes</span><strong>${Math.round(ko * 0.35)}</strong></div><div><span>Sin promoción destino abierta</span><strong>${ko - Math.round(ko * 0.4) - Math.round(ko * 0.35)}</strong></div></div>
              <p class="muted">Los alumnos OK quedan como <strong>Preinscritos</strong> y se reparten en secciones con la matrícula batch.</p>`; } }
      ],
      onFinish: (d) => {
        ['Paola Vargas Ruiz', 'Joel Medina Cano', 'Karen Soto Aliaga', 'Bruno Chávez Luna', 'Daniela Paredes Ríos'].forEach((n, i) => D.MATRICULAS.unshift({ id: Date.now() + i, alumno: n, dni: '7' + (4000000 + i * 137), producto: d.prods[i % d.prods.length], promocion: d.prods[i % d.prods.length] + '-2027I-LCE-II', seccion: '—', tipo: 'Secuencial', descuento: '—', pago: 'Pendiente', docs: 'Completos', estado: 'Preinscrito' }));
        ctx.refresh();
        toast(`Carga hábil finalizada: ${d.ok} alumnos pre-inscritos.`, 'success');
      }
    });
  }

  /* ------------------------------- Trámites -------------------------------- */
  function nuevoTramite(alumno) {
    modal({
      title: 'Registrar trámite académico', saveText: 'Registrar',
      body: `<div class="form-grid">
        <div class="field full"><label for="t1">Alumno *</label><input class="input" id="t1" name="alumno" value="${esc(alumno || '')}" required></div>
        <div class="field"><label for="t2">Tipo</label><select class="select" id="t2" name="tipo">${opts(['Cambio de sección', 'Traslado de sede', 'Retiro', 'Reingreso', 'Cambio de matrícula'])}</select></div>
        <div class="field"><label for="t3">Fecha</label><input class="input" id="t3" value="02/12/2026" disabled></div>
        <div class="field full"><label for="t4">Detalle *</label><input class="input" id="t4" name="detalle" required placeholder="Ej. Pasar de la sección B a la A"></div></div>`,
      onSave: (frm) => {
        const v = Object.fromEntries(new FormData(frm));
        D.TRAMITES_ACAD.unshift({ id: 'TA-' + String(413 + D.TRAMITES_ACAD.length - 5).padStart(4, '0'), alumno: v.alumno, tipo: v.tipo, detalle: v.detalle, fecha: '02/12/2026', estado: 'En revisión' });
        if (location.hash === '#tramites') show();
        toast('Trámite registrado y enviado a revisión.', 'success');
      }
    });
  }

  function tramites(host) {
    const table = dataTable(host, {
      rows: D.TRAMITES_ACAD, searchPlaceholder: 'Buscar trámite, alumno…', pageSize: 6,
      columns: [
        { field: 'id', header: 'N.º', render: (r) => `<strong>${esc(r.id)}</strong>` },
        { field: 'alumno', header: 'Alumno' },
        { field: 'tipo', header: 'Tipo' },
        { field: 'detalle', header: 'Detalle' },
        { field: 'fecha', header: 'Fecha' },
        { field: 'estado', header: 'Estado', render: (r) => badge(r.estado) }
      ],
      actions: [
        { key: 'ap', icon: 'check', label: 'Aprobar', onClick: (r) => { r.estado = 'Aprobado'; table.refresh(); toast(`Trámite ${r.id} aprobado.`, 'success'); } },
        { key: 'ob', icon: 'alert', label: 'Observar', danger: true, onClick: (r) => { r.estado = 'Observado'; table.refresh(); toast(`Trámite ${r.id} observado.`); } }
      ]
    });
  }

  /* -------------------------------- Router --------------------------------- */
  const VIEWS = {
    bandeja: { title: 'Bandeja de matrícula', desc: 'Prematrículas y matrículas del periodo. Un alumno se matricula cuando paga y presenta documentos.', action: 'Nueva prematrícula' },
    tramites: { title: 'Trámites académicos', desc: 'Cambios de sección, traslados de sede, retiros, reingresos y cambios de matrícula.', action: 'Nuevo trámite' }
  };
  let current = 'bandeja', ctx = null;

  function show() {
    const key = VIEWS[location.hash.replace('#', '')] ? location.hash.replace('#', '') : 'bandeja';
    const v = VIEWS[key]; current = key;
    document.getElementById('crumb').textContent = v.title;
    document.getElementById('viewTitle').textContent = v.title;
    document.getElementById('viewDesc').textContent = v.desc;
    document.title = `${v.title} · Matrícula · Zegel IPAE`;
    document.querySelector('#newBtn span').textContent = v.action;
    const chb = document.getElementById('chBtn'); if (chb) chb.hidden = key !== 'bandeja';
    const host = document.getElementById('view');
    if (key === 'bandeja') { const b = bandeja(host); ctx = { refresh: () => show() }; hydrateIcons(host); void b; }
    else tramites(host);
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    document.getElementById('newBtn').addEventListener('click', () => (current === 'bandeja' ? nuevaPrematricula(ctx) : nuevoTramite('')));
    // Botón secundario: carga hábil (solo en la bandeja)
    const ch = document.createElement('button');
    ch.type = 'button'; ch.className = 'btn btn-outline'; ch.id = 'chBtn'; ch.innerHTML = `${icon('layers')} <span>Carga hábil</span>`;
    const nb = document.getElementById('newBtn'), fila = document.createElement('div');
    fila.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap'; nb.replaceWith(fila); fila.append(ch, nb);
    ch.addEventListener('click', () => cargaHabil(ctx));
    show();
    window.addEventListener('hashchange', show);
  });
})();
