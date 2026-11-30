/* ==========================================================================
   zegel-config.js — Mantenedores del aplicativo Zegel (carreras, periodos, sedes)
   Un solo motor genérico: cada mantenedor declara columnas y campos.
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons } = window.Icons;
  const { esc, toast, modal, dataTable } = window.UI;

  const estadoBadge = (e) => `<span class="badge ${e === 'Activo' || e === 'En curso' ? 'success' : e === 'Programado' ? 'info' : 'neutral'}">${esc(e)}</span>`;

  /* --------------------- Definición de cada mantenedor --------------------- */
  const MANT = {
    carreras: {
      title: 'Carreras', single: 'carrera', nuevo: 'Nueva carrera', desc: 'Programas de estudio que ofrece Zegel IPAE.',
      rows: [
        { codigo: 'DSI', nombre: 'Desarrollo de sistemas de información', duracion: '3 años', modalidad: 'Presencial / Virtual', estado: 'Activo' },
        { codigo: 'CON', nombre: 'Contabilidad', duracion: '3 años', modalidad: 'Presencial / Virtual', estado: 'Activo' },
        { codigo: 'ADM', nombre: 'Administración de empresas', duracion: '3 años', modalidad: 'Presencial / Virtual', estado: 'Activo' },
        { codigo: 'MKT', nombre: 'Marketing', duracion: '3 años', modalidad: 'Presencial', estado: 'Activo' },
        { codigo: 'NEG', nombre: 'Negocios internacionales', duracion: '3 años', modalidad: 'Presencial', estado: 'Activo' },
        { codigo: 'ABT', nombre: 'Administración bancaria', duracion: '3 años', modalidad: 'Virtual', estado: 'Activo' },
        { codigo: 'GTH', nombre: 'Gestión del talento humano', duracion: '3 años', modalidad: 'Virtual', estado: 'Inactivo' },
        { codigo: 'LOG', nombre: 'Logística', duracion: '3 años', modalidad: 'Semipresencial', estado: 'Activo' }
      ],
      fields: [
        { name: 'codigo', label: 'Código', required: true },
        { name: 'nombre', label: 'Nombre de la carrera', required: true, full: true },
        { name: 'duracion', label: 'Duración', options: ['2 años', '3 años'] },
        { name: 'modalidad', label: 'Modalidad', options: ['Presencial', 'Virtual', 'Semipresencial', 'Presencial / Virtual'] },
        { name: 'estado', label: 'Estado', options: ['Activo', 'Inactivo'] }
      ]
    },
    periodos: {
      title: 'Periodos académicos', single: 'periodo', nuevo: 'Nuevo periodo', desc: 'Calendario de periodos y fechas de matrícula.',
      rows: [
        { codigo: '2027-I', inicio: '23/03/2027', fin: '18/07/2027', matricula: '01/02 – 20/03', estado: 'Programado' },
        { codigo: '2026-II', inicio: '18/08/2026', fin: '13/12/2026', matricula: '01/07 – 15/08', estado: 'En curso' },
        { codigo: '2026-I', inicio: '23/03/2026', fin: '19/07/2026', matricula: '02/02 – 20/03', estado: 'Cerrado' },
        { codigo: '2025-II', inicio: '18/08/2025', fin: '14/12/2025', matricula: '01/07 – 15/08', estado: 'Cerrado' }
      ],
      fields: [
        { name: 'codigo', label: 'Código', required: true },
        { name: 'estado', label: 'Estado', options: ['Programado', 'En curso', 'Cerrado'] },
        { name: 'inicio', label: 'Inicio de clases', required: true },
        { name: 'fin', label: 'Fin de clases', required: true },
        { name: 'matricula', label: 'Rango de matrícula', full: true }
      ]
    },
    sedes: {
      title: 'Sedes', single: 'sede', nuevo: 'Nueva sede', desc: 'Locales donde se dictan las carreras presenciales.',
      rows: [
        { codigo: 'LCE', nombre: 'Lima Centro', distrito: 'Cercado de Lima', aulas: 42, estado: 'Activo' },
        { codigo: 'IND', nombre: 'Independencia', distrito: 'Independencia', aulas: 36, estado: 'Activo' },
        { codigo: 'SJL', nombre: 'San Juan de Lurigancho', distrito: 'SJL', aulas: 30, estado: 'Activo' },
        { codigo: 'ATE', nombre: 'Ate', distrito: 'Ate', aulas: 28, estado: 'Activo' },
        { codigo: 'SMP', nombre: 'San Miguel', distrito: 'San Miguel', aulas: 24, estado: 'Activo' },
        { codigo: 'CHI', nombre: 'Chiclayo', distrito: 'Chiclayo', aulas: 20, estado: 'Inactivo' },
        { codigo: 'ARE', nombre: 'Arequipa', distrito: 'Arequipa', aulas: 22, estado: 'Activo' }
      ],
      fields: [
        { name: 'codigo', label: 'Código', required: true },
        { name: 'nombre', label: 'Nombre de la sede', required: true },
        { name: 'distrito', label: 'Distrito / ciudad' },
        { name: 'aulas', label: 'N.º de aulas', type: 'number' },
        { name: 'estado', label: 'Estado', options: ['Activo', 'Inactivo'] }
      ]
    }
  };

  // Columnas de tabla derivadas de los campos (el estado se pinta como badge)
  const columnsFor = (m) => m.fields.map((f) => ({
    field: f.name, header: f.label,
    render: f.name === 'estado' ? (r) => estadoBadge(r.estado) : f.name === 'codigo' ? (r) => `<strong>${esc(r.codigo)}</strong>` : undefined
  }));

  /** Formulario genérico de alta / edición. */
  function form(m, table, row) {
    const v = row || {};
    modal({
      title: row ? `Editar ${m.single}` : m.nuevo,
      saveText: row ? 'Guardar cambios' : 'Crear',
      body: `<div class="form-grid">${m.fields.map((f) => `
        <div class="field ${f.full ? 'full' : ''}">
          <label for="m-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
          ${f.options
            ? `<select class="select" id="m-${f.name}" name="${f.name}">${f.options.map((o) => `<option ${o === v[f.name] ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
            : `<input class="input" id="m-${f.name}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v[f.name] ?? '')}" ${f.required ? 'required' : ''}>`}
        </div>`).join('')}</div>`,
      onSave: (frm) => {
        const data = Object.fromEntries(new FormData(frm));
        if (row) Object.assign(row, data); else m.rows.unshift(data);
        table.setRows(m.rows);
        toast(row ? 'Registro actualizado.' : 'Registro creado.', 'success');
      }
    });
  }

  let current = null;

  /** Muestra el mantenedor indicado en el #hash. */
  function show() {
    const key = location.hash.replace('#', '') || 'carreras';
    const m = MANT[key] || MANT.carreras;

    document.getElementById('crumb').textContent = m.title;
    document.getElementById('viewTitle').textContent = m.title;
    document.getElementById('viewDesc').textContent = m.desc;
    document.querySelector('#newBtn span').textContent = m.nuevo;
    document.title = `${m.title} · Zegel IPAE`;

    const table = dataTable(document.getElementById('view'), {
      rows: m.rows,
      searchPlaceholder: `Buscar ${m.single}`,
      columns: columnsFor(m),
      actions: [
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => form(m, table, r) },
        { key: 'del', icon: 'trash', label: 'Desactivar', danger: true, onClick: (r) => { r.estado = 'Inactivo'; table.refresh(); toast('Registro desactivado.', 'success'); } }
      ]
    });
    current = { m, table };
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    document.getElementById('newBtn').addEventListener('click', () => current && form(current.m, current.table));
    show();
    window.addEventListener('hashchange', show);
  });
})();
