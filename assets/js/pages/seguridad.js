/* ==========================================================================
   seguridad.js — Configuración > Seguridad (única sección de Configuración)
   Vistas por #hash: usuarios, roles, accesos, politicas, auditoria.
   Datos de ejemplo en memoria (se pierden al recargar).
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, initials, toast, modal, dataTable } = window.UI;

  /* ----------------------------- Datos de ejemplo ----------------------------- */
  const INSTITUTOS = [
    { key: 'idat', name: 'IDAT', color: 'var(--c-idat)' },
    { key: 'zegel', name: 'Zegel IPAE', color: 'var(--c-zegel)' },
    { key: 'corriente', name: 'Corriente Alterna', color: 'var(--c-corriente)' },
    { key: 'its', name: 'ITS', color: 'var(--c-its)' }
  ];

  const ROLES = [
    { id: 1, name: 'Administrador general', desc: 'Acceso total a Configuración y a los 4 aplicativos.', users: 3, estado: 'Activo' },
    { id: 2, name: 'Coordinador académico', desc: 'Gestiona mantenedores académicos de su instituto.', users: 14, estado: 'Activo' },
    { id: 3, name: 'Docente', desc: 'Cursos, notas y asistencia de sus secciones.', users: 412, estado: 'Activo' },
    { id: 4, name: 'Estudiante', desc: 'Campus virtual: cursos, pagos y trámites.', users: 18240, estado: 'Activo' },
    { id: 5, name: 'Caja / Tesorería', desc: 'Consulta y registro de pagos.', users: 9, estado: 'Activo' },
    { id: 6, name: 'Soporte TI', desc: 'Restablece accesos y revisa auditoría.', users: 4, estado: 'Inactivo' }
  ];

  let USUARIOS = [
    { id: 1, nombre: 'Andrea Arcela', correo: 'aarcela@inlearning.edu.pe', rol: 'Administrador general', apps: ['idat', 'zegel', 'corriente', 'its'], estado: 'Activo', acceso: '27/11/2026 09:12' },
    { id: 2, nombre: 'César Córdova', correo: 'ccordova@zegel.edu.pe', rol: 'Coordinador académico', apps: ['zegel'], estado: 'Activo', acceso: '27/11/2026 08:40' },
    { id: 3, nombre: 'Yury Saccatoma', correo: 'ysaccatoma@idat.edu.pe', rol: 'Coordinador académico', apps: ['idat'], estado: 'Activo', acceso: '26/11/2026 18:05' },
    { id: 4, nombre: 'Claudia Sarovia', correo: 'csarovia@corrientealterna.edu.pe', rol: 'Docente', apps: ['corriente'], estado: 'Activo', acceso: '26/11/2026 16:22' },
    { id: 5, nombre: 'Luis Paredes', correo: 'lparedes@inlearning.edu.pe', rol: 'Caja / Tesorería', apps: ['idat', 'zegel'], estado: 'Bloqueado', acceso: '20/11/2026 11:47' },
    { id: 6, nombre: 'María Quispe', correo: 'mquispe@its.edu.pe', rol: 'Docente', apps: ['its'], estado: 'Activo', acceso: '25/11/2026 07:58' },
    { id: 7, nombre: 'Jorge Salazar', correo: 'jsalazar@inlearning.edu.pe', rol: 'Soporte TI', apps: ['idat', 'zegel', 'corriente', 'its'], estado: 'Inactivo', acceso: '02/10/2026 10:10' },
    { id: 8, nombre: 'Lucía Ramos', correo: 'lramos@zegel.edu.pe', rol: 'Docente', apps: ['zegel'], estado: 'Activo', acceso: '27/11/2026 07:31' }
  ];

  // Matriz rol × aplicativo (accesos)
  const ACCESOS = {
    'Administrador general': { idat: true, zegel: true, corriente: true, its: true },
    'Coordinador académico': { idat: true, zegel: true, corriente: true, its: true },
    'Docente': { idat: true, zegel: true, corriente: true, its: true },
    'Estudiante': { idat: true, zegel: true, corriente: true, its: false },
    'Caja / Tesorería': { idat: true, zegel: true, corriente: false, its: false },
    'Soporte TI': { idat: false, zegel: false, corriente: false, its: false }
  };

  const AUDITORIA = [
    { fecha: '27/11/2026 09:12', usuario: 'Andrea Arcela', accion: 'Inicio de sesión', modulo: 'InLearning', ip: '190.41.22.10' },
    { fecha: '27/11/2026 08:55', usuario: 'César Córdova', accion: 'Editó periodo 2026-II', modulo: 'Zegel IPAE', ip: '190.41.22.31' },
    { fecha: '26/11/2026 18:05', usuario: 'Yury Saccatoma', accion: 'Creó carrera', modulo: 'IDAT', ip: '181.65.10.4' },
    { fecha: '26/11/2026 17:30', usuario: 'Andrea Arcela', accion: 'Asignó rol Docente', modulo: 'Seguridad', ip: '190.41.22.10' },
    { fecha: '26/11/2026 12:14', usuario: 'Sistema', accion: 'Bloqueo por 5 intentos fallidos', modulo: 'Seguridad', ip: '200.48.6.77' },
    { fecha: '25/11/2026 10:02', usuario: 'Jorge Salazar', accion: 'Restableció contraseña', modulo: 'Seguridad', ip: '190.41.22.18' },
    { fecha: '25/11/2026 09:40', usuario: 'Luis Paredes', accion: 'Exportó reporte de pagos', modulo: 'Zegel IPAE', ip: '190.41.22.44' }
  ];

  /* ------------------------------- Helpers ------------------------------- */
  const estadoBadge = (e) => `<span class="badge ${e === 'Activo' ? 'success' : e === 'Bloqueado' ? 'error' : 'neutral'}">${esc(e)}</span>`;
  const appDots = (keys) => INSTITUTOS.filter((i) => keys.includes(i.key)).map((i) => `<span class="app-dot" style="background:${i.color}" title="${esc(i.name)}"></span>`).join('');

  /* --------------------------- Definición de vistas --------------------------- */
  const VIEWS = {
    usuarios: {
      title: 'Usuarios',
      desc: 'Administra quién puede ingresar a InLearning y a qué aplicativos.',
      action: 'Nuevo usuario',
      render: renderUsuarios
    },
    roles: {
      title: 'Roles y perfiles',
      desc: 'Agrupa permisos por perfil y asígnalos a los usuarios.',
      action: 'Nuevo rol',
      render: renderRoles
    },
    accesos: {
      title: 'Accesos por aplicativo',
      desc: 'Define qué roles pueden ingresar a cada instituto desde la malla.',
      action: 'Guardar cambios',
      render: renderAccesos
    },
    politicas: {
      title: 'Políticas de contraseña',
      desc: 'Reglas aplicadas a todos los usuarios de InLearning.',
      action: 'Guardar políticas',
      render: renderPoliticas
    },
    auditoria: {
      title: 'Auditoría',
      desc: 'Registro de accesos y cambios realizados en la plataforma.',
      action: 'Exportar',
      render: renderAuditoria
    }
  };

  /* ----------------------------- Vista: Usuarios ----------------------------- */
  let usersTable = null;
  function renderUsuarios(host) {
    usersTable = dataTable(host, {
      rows: USUARIOS,
      searchPlaceholder: 'Buscar por nombre, correo o rol',
      pageSize: 6,
      columns: [
        { field: 'nombre', header: 'Usuario', render: (r) => `<div class="cell-user"><span class="avatar">${esc(initials(r.nombre))}</span><div><strong>${esc(r.nombre)}</strong><small>${esc(r.correo)}</small></div></div>` },
        { field: 'rol', header: 'Rol' },
        { field: 'apps', header: 'Aplicativos', render: (r) => appDots(r.apps) },
        { field: 'acceso', header: 'Último acceso' },
        { field: 'estado', header: 'Estado', render: (r) => estadoBadge(r.estado) }
      ],
      actions: [
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: (r) => userForm(r) },
        { key: 'reset', icon: 'key', label: 'Restablecer contraseña', onClick: (r) => toast(`Se envió un enlace de restablecimiento a ${r.correo}.`, 'success') },
        { key: 'del', icon: 'trash', label: 'Eliminar', danger: true, onClick: (r) => confirmDelete(r) }
      ]
    });
  }

  /** Formulario de creación / edición de usuario. */
  function userForm(row) {
    const u = row || { nombre: '', correo: '', rol: '', apps: [], estado: 'Activo' };
    modal({
      title: row ? 'Editar usuario' : 'Nuevo usuario',
      saveText: row ? 'Guardar cambios' : 'Crear usuario',
      body: `
        <div class="form-grid">
          <div class="field full"><label for="f-nombre">Nombre completo *</label><input class="input" id="f-nombre" name="nombre" value="${esc(u.nombre)}" required></div>
          <div class="field full"><label for="f-correo">Correo institucional *</label><input class="input" id="f-correo" name="correo" type="email" value="${esc(u.correo)}" required></div>
          <div class="field"><label for="f-rol">Rol *</label>
            <select class="select" id="f-rol" name="rol" required>
              <option value="">Selecciona</option>
              ${ROLES.map((r) => `<option ${r.name === u.rol ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
            </select></div>
          <div class="field"><label for="f-estado">Estado</label>
            <select class="select" id="f-estado" name="estado">
              ${['Activo', 'Inactivo', 'Bloqueado'].map((e) => `<option ${e === u.estado ? 'selected' : ''}>${e}</option>`).join('')}
            </select></div>
          <div class="field full"><label>Aplicativos a los que accede</label>
            <div style="display:flex;gap:16px;flex-wrap:wrap">
              ${INSTITUTOS.map((i) => `<label class="check"><input type="checkbox" name="apps" value="${i.key}" ${u.apps.includes(i.key) ? 'checked' : ''}><span class="app-dot" style="background:${i.color}"></span>${esc(i.name)}</label>`).join('')}
            </div></div>
        </div>`,
      onSave: (form) => {
        const fd = new FormData(form);
        const data = { nombre: fd.get('nombre').trim(), correo: fd.get('correo').trim(), rol: fd.get('rol'), estado: fd.get('estado'), apps: fd.getAll('apps') };
        if (row) Object.assign(row, data);
        else USUARIOS = [{ id: Date.now(), acceso: '—', ...data }, ...USUARIOS];
        usersTable.setRows(USUARIOS);
        toast(row ? 'Usuario actualizado.' : 'Usuario creado.', 'success');
      }
    });
  }

  function confirmDelete(row) {
    modal({
      title: 'Eliminar usuario',
      saveText: 'Eliminar',
      body: `<p>¿Seguro que deseas eliminar a <strong>${esc(row.nombre)}</strong>? Perderá el acceso a todos los aplicativos.</p>`,
      onSave: () => {
        USUARIOS = USUARIOS.filter((u) => u !== row);
        usersTable.setRows(USUARIOS);
        toast('Usuario eliminado.', 'success');
      }
    });
  }

  /* ------------------------------ Vista: Roles ------------------------------ */
  function renderRoles(host) {
    dataTable(host, {
      rows: ROLES,
      searchPlaceholder: 'Buscar rol',
      columns: [
        { field: 'name', header: 'Rol', render: (r) => `<strong>${esc(r.name)}</strong>` },
        { field: 'desc', header: 'Descripción', render: (r) => `<span class="muted">${esc(r.desc)}</span>` },
        { field: 'users', header: 'Usuarios', className: 'txt-right', render: (r) => r.users.toLocaleString('es-PE') },
        { field: 'estado', header: 'Estado', render: (r) => estadoBadge(r.estado) }
      ],
      actions: [
        { key: 'perm', icon: 'shield', label: 'Permisos', onClick: (r) => permisosModal(r) },
        { key: 'edit', icon: 'edit', label: 'Editar', onClick: () => toast('Edición de rol: mismo patrón que Usuarios.') }
      ]
    });
  }

  /** Permisos de un rol agrupados por módulo. */
  function permisosModal(rol) {
    const modulos = ['Malla de aplicativos', 'Configuración › Seguridad', 'Mantenedores del aplicativo', 'Académico', 'Pagos y trámites', 'Reportes'];
    const ops = ['Ver', 'Crear', 'Editar', 'Eliminar'];
    const full = rol.name === 'Administrador general';
    modal({
      title: `Permisos · ${rol.name}`,
      saveText: 'Guardar permisos',
      width: '720px',
      body: `<div class="table-card"><table class="data"><thead><tr><th>Módulo</th>${ops.map((o) => `<th class="txt-center">${o}</th>`).join('')}</tr></thead><tbody>
        ${modulos.map((m, mi) => `<tr><td>${esc(m)}</td>${ops.map((o, oi) => `<td class="txt-center"><input type="checkbox" class="check" style="accent-color:var(--brand);width:16px;height:16px" ${full || oi === 0 || (mi > 2 && oi < 3) ? 'checked' : ''} aria-label="${o} ${esc(m)}"></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`,
      onSave: () => toast('Permisos guardados.', 'success')
    });
  }

  /* ----------------------- Vista: Accesos por aplicativo ----------------------- */
  function renderAccesos(host) {
    host.innerHTML = `
      <div class="alert" style="margin-bottom:16px">${icon('info')}<span>Los mantenedores de cada instituto (carreras, periodos, sedes…) se administran dentro de su propio aplicativo. Aquí solo se define <strong>quién puede entrar</strong> a cada uno.</span></div>
      <div class="table-card access-matrix"><div class="table-scroll"><table class="data">
        <thead><tr><th>Rol</th>${INSTITUTOS.map((i) => `<th class="txt-center"><span class="app-dot" style="background:${i.color}"></span>${esc(i.name)}</th>`).join('')}</tr></thead>
        <tbody>${Object.entries(ACCESOS).map(([rol, perms]) => `<tr><td><strong>${esc(rol)}</strong></td>${INSTITUTOS.map((i) => `<td class="txt-center"><label class="check"><input type="checkbox" data-rol="${esc(rol)}" data-app="${i.key}" ${perms[i.key] ? 'checked' : ''} aria-label="${esc(rol)} en ${esc(i.name)}"></label></td>`).join('')}</tr>`).join('')}</tbody>
      </table></div></div>`;
    // Actualiza la matriz en memoria al marcar/desmarcar
    host.addEventListener('change', (e) => {
      const c = e.target.closest('input[data-rol]');
      if (c) ACCESOS[c.dataset.rol][c.dataset.app] = c.checked;
    });
  }

  /* ---------------------- Vista: Políticas de contraseña ---------------------- */
  function renderPoliticas(host) {
    host.innerHTML = `
      <div class="grid grid-2-1">
        <div class="card"><div class="card-body" style="display:grid;gap:18px">
          <div class="form-grid">
            <div class="field"><label for="p-min">Longitud mínima</label><input class="input" id="p-min" type="number" value="8" min="6"></div>
            <div class="field"><label for="p-exp">Caducidad (días)</label><input class="input" id="p-exp" type="number" value="90"></div>
            <div class="field"><label for="p-int">Intentos antes de bloquear</label><input class="input" id="p-int" type="number" value="5"></div>
            <div class="field"><label for="p-hist">No repetir últimas</label><input class="input" id="p-hist" type="number" value="3"></div>
          </div>
          <div style="display:grid;gap:10px">
            <label class="check"><input type="checkbox" checked> Exigir mayúsculas y minúsculas</label>
            <label class="check"><input type="checkbox" checked> Exigir al menos un número</label>
            <label class="check"><input type="checkbox"> Exigir un carácter especial</label>
            <label class="check"><input type="checkbox" checked> Cambiar contraseña en el primer ingreso</label>
            <label class="check"><input type="checkbox"> Doble factor (2FA) para administradores</label>
          </div>
        </div></div>
        <div class="card"><div class="card-head"><h4>Resumen</h4></div><div class="card-body" style="display:grid;gap:12px">
          <p class="muted">Se aplica a los usuarios de los 4 aplicativos.</p>
          <div class="todo-item"><span class="ic">${icon('lock')}</span><div class="txt"><strong>Contraseña segura</strong><small>8+ caracteres, número y mayúsculas</small></div></div>
          <div class="todo-item"><span class="ic">${icon('clock')}</span><div class="txt"><strong>Renovación</strong><small>Cada 90 días</small></div></div>
          <div class="todo-item"><span class="ic">${icon('alert')}</span><div class="txt"><strong>Bloqueo</strong><small>Tras 5 intentos fallidos</small></div></div>
        </div></div>
      </div>`;
  }

  /* ----------------------------- Vista: Auditoría ----------------------------- */
  function renderAuditoria(host) {
    dataTable(host, {
      rows: AUDITORIA,
      searchPlaceholder: 'Buscar por usuario, acción o módulo',
      toolbarRight: `<select class="select" style="min-height:38px;width:auto" aria-label="Módulo"><option>Todos los módulos</option>${INSTITUTOS.map((i) => `<option>${esc(i.name)}</option>`).join('')}<option>Seguridad</option></select>`,
      columns: [
        { field: 'fecha', header: 'Fecha y hora' },
        { field: 'usuario', header: 'Usuario', render: (r) => `<strong>${esc(r.usuario)}</strong>` },
        { field: 'accion', header: 'Acción' },
        { field: 'modulo', header: 'Módulo', render: (r) => `<span class="badge brand">${esc(r.modulo)}</span>` },
        { field: 'ip', header: 'IP', render: (r) => `<span class="muted">${esc(r.ip)}</span>` }
      ]
    });
  }

  /* -------------------------- Enrutador por #hash -------------------------- */
  function show() {
    const key = location.hash.replace('#', '') || 'usuarios';
    const v = VIEWS[key] || VIEWS.usuarios;

    document.getElementById('crumb').textContent = v.title;
    document.getElementById('viewTitle').textContent = v.title;
    document.getElementById('viewDesc').textContent = v.desc;
    document.title = `${v.title} · Seguridad · InLearning`;

    // Botón principal de la vista
    const actions = document.getElementById('viewActions');
    actions.innerHTML = `<button class="btn btn-primary" type="button" id="mainAction">${icon(key === 'usuarios' || key === 'roles' ? 'plus' : key === 'auditoria' ? 'download' : 'check')}${esc(v.action)}</button>`;
    document.getElementById('mainAction').addEventListener('click', () => {
      if (key === 'usuarios' || !VIEWS[key]) userForm();
      else if (key === 'roles') toast('Creación de rol: mismo formulario que Usuarios.');
      else if (key === 'auditoria') toast('Exportación a Excel (demostración).', 'success');
      else toast('Cambios guardados.', 'success');
    });

    // Se recrea el contenedor para limpiar eventos de la vista anterior
    const old = document.getElementById('view');
    const fresh = old.cloneNode(false);
    old.replaceWith(fresh);
    v.render(fresh);
    hydrateIcons(fresh);
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    show();
    window.addEventListener('hashchange', show);
  });
})();
