/* ==========================================================================
   ui.js — Componentes reutilizables: toast, modal, tabla de configuración,
   tabs y utilidades. Sin dependencias externas.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;

  /* ------------------------------ Utilidades ------------------------------ */

  /** Escapa texto para insertarlo en HTML de forma segura. */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Iniciales para avatares: "Andrea Arcela" → "AA". */
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  /** Formato de moneda en soles: 420 → "S/ 420.00". */
  const money = (n) => 'S/ ' + Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /** Usuario de la sesión de demostración (se guarda en el login). */
  function getUser() {
    try { return JSON.parse(sessionStorage.getItem('inl_user')) || { name: 'Andrea Arcela', role: 'Administrador' }; }
    catch { return { name: 'Andrea Arcela', role: 'Administrador' }; }
  }

  /* -------------------------------- Toast -------------------------------- */

  /** Muestra una notificación temporal abajo a la derecha. */
  function toast(message, type = 'info') {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `${icon(type === 'success' ? 'check' : 'info')}<span>${esc(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3200); // Se elimina sola a los 3.2 s
  }

  /* -------------------------------- Modal -------------------------------- */

  /**
   * Abre un modal.
   * @param {object} opts
   * @param {string} opts.title      Título del modal.
   * @param {string} opts.body       HTML del contenido.
   * @param {string} [opts.saveText] Texto del botón principal (si se omite, no se muestra).
   * @param {Function} [opts.onSave] Recibe el <form>; devolver false evita cerrar.
   * @param {string} [opts.width]    Ancho máximo opcional (ej. "720px").
   */
  function modal({ title, body, saveText, onSave, width }) {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML = `
      <form class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate ${width ? `style="width:min(${width},100%)"` : ''}>
        <div class="modal-head">
          <h4>${esc(title)}</h4>
          <button type="button" class="icon-btn" data-close aria-label="Cerrar">${icon('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-foot">
          <button type="button" class="btn btn-outline" data-close>${saveText ? 'Cancelar' : 'Cerrar'}</button>
          ${saveText ? `<button type="submit" class="btn btn-primary">${esc(saveText)}</button>` : ''}
        </div>
      </form>`;
    document.body.appendChild(back);
    hydrateIcons(back);

    const form = back.querySelector('form');
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };

    // Cerrar con botón, clic fuera o tecla Escape
    back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    document.addEventListener('keydown', onKey);

    // Guardar: valida campos [required] antes de llamar a onSave
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      form.querySelectorAll('[required]').forEach((f) => {
        const bad = !String(f.value).trim();
        f.classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) { toast('Completa los campos obligatorios.', 'info'); return; }
      if (onSave && onSave(form) === false) return;
      close();
    });

    // Foco inicial en el primer campo
    const first = form.querySelector('input, select, textarea');
    if (first) first.focus();
    return { close, form };
  }

  /* --------------------- Tabla de configuración (CRUD) --------------------- */

  /**
   * Renderiza una tabla con búsqueda, paginación y acciones
   * (equivalente HTML/JS del componente config-table de SigOne).
   * @param {HTMLElement} host
   * @param {object} cfg
   * @param {Array}  cfg.columns  [{ field, header, render?(row), className? }]
   * @param {Array}  cfg.rows     Datos.
   * @param {Array}  [cfg.actions] [{ key, icon, label, danger?, onClick(row) }]
   * @param {string} [cfg.searchPlaceholder]
   * @param {string} [cfg.toolbarRight] HTML extra (botón "Nuevo", filtros…).
   * @param {number} [cfg.pageSize]
   */
  function dataTable(host, cfg) {
    const state = { query: '', page: 1, pageSize: cfg.pageSize || 6 };

    // Contenedor nuevo en cada render: evita acumular listeners si se vuelve a pintar
    const wrap = document.createElement('div');
    host.replaceChildren(wrap);
    host = wrap;

    host.innerHTML = `
      <div class="table-card">
        <div class="table-toolbar">
          <div class="input-wrap">
            ${icon('search', 'lead')}
            <input class="input" type="search" placeholder="${esc(cfg.searchPlaceholder || 'Buscar')}" aria-label="Buscar">
          </div>
          <div class="toolbar-right" style="display:flex;gap:10px;flex-wrap:wrap">${cfg.toolbarRight || ''}</div>
        </div>
        <div class="table-scroll"><table class="data"><thead></thead><tbody></tbody></table></div>
        <div class="table-footer"><span class="count"></span><div class="pager"></div></div>
      </div>`;
    hydrateIcons(host);

    const thead = host.querySelector('thead');
    const tbody = host.querySelector('tbody');
    const count = host.querySelector('.count');
    const pager = host.querySelector('.pager');
    const hasActions = cfg.actions && cfg.actions.length;

    // Cabecera
    thead.innerHTML = `<tr>${cfg.columns.map((c) => `<th class="${c.className || ''}">${esc(c.header)}</th>`).join('')}${hasActions ? '<th class="txt-center">Acciones</th>' : ''}</tr>`;

    // Búsqueda: filtra en todos los campos de texto de la fila
    host.querySelector('input[type="search"]').addEventListener('input', (e) => {
      state.query = e.target.value.toLowerCase();
      state.page = 1;
      draw();
    });

    function filtered() {
      if (!state.query) return cfg.rows;
      return cfg.rows.filter((r) => Object.values(r).join(' ').toLowerCase().includes(state.query));
    }

    function draw() {
      const list = filtered();
      const pages = Math.max(1, Math.ceil(list.length / state.pageSize));
      state.page = Math.min(state.page, pages);
      const start = (state.page - 1) * state.pageSize;
      const slice = list.slice(start, start + state.pageSize);

      // Cuerpo
      if (!slice.length) {
        tbody.innerHTML = `<tr><td class="empty" colspan="${cfg.columns.length + (hasActions ? 1 : 0)}">No se encontraron registros.</td></tr>`;
      } else {
        tbody.innerHTML = slice.map((row, i) => `<tr data-i="${start + i}">
          ${cfg.columns.map((c) => `<td class="${c.className || ''}">${c.render ? c.render(row) : esc(row[c.field])}</td>`).join('')}
          ${hasActions ? `<td class="txt-center"><div class="row-actions">${cfg.actions.map((a) => `<button type="button" class="icon-btn ${a.danger ? 'danger' : ''}" data-act="${a.key}" title="${esc(a.label)}" aria-label="${esc(a.label)}">${icon(a.icon)}</button>`).join('')}</div></td>` : ''}
        </tr>`).join('');
      }

      // Pie: contador y paginador
      count.textContent = list.length ? `Mostrando ${start + 1}–${start + slice.length} de ${list.length}` : '0 registros';
      pager.innerHTML = `<button type="button" data-p="prev" ${state.page === 1 ? 'disabled' : ''} aria-label="Anterior">‹</button>` +
        Array.from({ length: pages }, (_, i) => `<button type="button" data-p="${i + 1}" class="${i + 1 === state.page ? 'active' : ''}">${i + 1}</button>`).join('') +
        `<button type="button" data-p="next" ${state.page === pages ? 'disabled' : ''} aria-label="Siguiente">›</button>`;
    }

    // Delegación de eventos: acciones de fila y paginación
    host.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (act) {
        const row = filtered()[Number(act.closest('tr').dataset.i)];
        const action = cfg.actions.find((a) => a.key === act.dataset.act);
        if (action && row) action.onClick(row);
        return;
      }
      const p = e.target.closest('[data-p]');
      if (p && !p.disabled) {
        const v = p.dataset.p;
        state.page = v === 'prev' ? state.page - 1 : v === 'next' ? state.page + 1 : Number(v);
        draw();
      }
    });

    draw();
    // API mínima para refrescar tras crear/editar/eliminar
    return { refresh: draw, setRows(rows) { cfg.rows = rows; draw(); } };
  }

  /* --------------------------------- Tabs --------------------------------- */

  /** Activa tabs simples: botones .tab[data-tab] muestran [data-panel] del mismo valor. */
  function tabs(root, onChange) {
    root.querySelectorAll('.tab[data-tab]').forEach((t) => {
      t.addEventListener('click', () => {
        root.querySelectorAll('.tab[data-tab]').forEach((x) => x.classList.toggle('active', x === t));
        root.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
        if (onChange) onChange(t.dataset.tab);
      });
    });
  }


  /* --------------------------- Menú de usuario --------------------------- */

  /**
   * Convierte un botón [data-user-menu] en un desplegable según el rol:
   *  - Administrador: Configuración y Cerrar sesión.
   *  - Usuario normal: Ver perfil, Restablecer contraseña y Cerrar sesión.
   * @param {HTMLElement} btn  Botón del usuario (avatar + nombre).
   * @param {object} user      { name, role, email?, admin? }
   * @param {string} root      Ruta relativa a la raíz del prototipo ("" o "../").
   */
  function userMenu(btn, user, root = '') {
    const isAdmin = user.admin ?? /administrador/i.test(user.role || '');

    // 1) Opciones según el rol
    // Cada opción lleva una descripción corta (patrón tomado de Trilce)
    const items = isAdmin
      ? [
          { section: 'Administración' },
          { icon: 'chart', label: 'Dashboard de dirección', desc: 'Indicadores de los 4 institutos', href: `${root}dashboard.html` },
          { icon: 'settings', label: 'Configuración', desc: 'Seguridad, usuarios y accesos', href: `${root}configuracion/seguridad.html#usuarios` },
          { section: 'Seguridad' },
          { icon: 'shield', label: 'Verificación en dos pasos', desc: 'Protege tu cuenta con tu celular', action: '2fa', isNew: true },
          { sep: true },
          { icon: 'logout', label: 'Cerrar sesión', href: `${root}index.html`, logout: true, danger: true }
        ]
      : [
          { section: 'Mi cuenta' },
          { icon: 'user', label: 'Mi perfil', desc: 'Datos y preferencias de notificación', action: 'perfil' },
          { section: 'Seguridad' },
          { icon: 'key', label: 'Cambiar contraseña', desc: 'Actualiza tu clave de acceso', action: 'clave' },
          { icon: 'shield', label: 'Verificación en dos pasos', desc: 'Protege tu cuenta con tu celular', action: '2fa', isNew: true },
          { sep: true },
          { icon: 'logout', label: 'Cerrar sesión', href: `${root}index.html`, logout: true, danger: true }
        ];

    // 2) Panel desplegable (se inserta junto al botón)
    const wrap = document.createElement('div');
    wrap.className = 'user-menu';
    btn.replaceWith(wrap);
    wrap.appendChild(btn);
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('div');
    panel.className = 'user-menu-panel';
    panel.setAttribute('role', 'menu');
    panel.hidden = true;
    panel.innerHTML = `
      <div class="um-head">
        <span class="avatar">${esc(initials(user.name))}</span>
        <div><strong>${esc(user.name)}</strong><small>${esc(user.email || user.role)}</small></div>
      </div>
      ${items.map((it) => {
        if (it.sep) return '<hr>';
        if (it.section) return `<div class="um-section">${esc(it.section)}</div>`;
        // Contenido: ícono en recuadro + título (+ etiqueta "Nuevo") + descripción
        const inner = `<span class="um-ic">${icon(it.icon)}</span><span class="um-txt"><strong>${esc(it.label)}${it.isNew ? ' <span class="badge success">Nuevo</span>' : ''}</strong>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}</span>`;
        return it.href
          ? `<a role="menuitem" class="um-item ${it.danger ? 'danger' : ''}" href="${it.href}" ${it.logout ? 'data-logout' : ''}>${inner}</a>`
          : `<button role="menuitem" type="button" class="um-item" data-action="${it.action}">${inner}</button>`;
      }).join('')}`;
    wrap.appendChild(panel);

    // 3) Abrir / cerrar
    const setOpen = (open) => { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(panel.hidden); });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    // 4) Acciones del menú
    panel.addEventListener('click', (e) => {
      if (e.target.closest('[data-logout]')) sessionStorage.removeItem('inl_user');
      const act = e.target.closest('[data-action]');
      if (!act) return;
      setOpen(false);
      if (act.dataset.action === 'perfil') profileModal(user);
      if (act.dataset.action === 'clave') passwordModal();
      if (act.dataset.action === '2fa') twoFactorModal();
    });
  }

  /** Modal "Ver perfil" (usuario normal). */
  function profileModal(user) {
    const rows = [
      ['Nombre', user.name], ['Correo', user.email || '—'], ['Código', user.code || '—'],
      ['Carrera', user.career || '—'], ['Sede', user.campus || '—'], ['Celular', user.phone || '—']
    ];
    modal({
      title: 'Mi perfil',
      body: `
        <div class="cell-user"><span class="avatar" style="width:56px;height:56px;font-size:18px">${esc(initials(user.name))}</span>
          <div><strong style="font-size:var(--fs-h5)">${esc(user.name)}</strong><small>${esc(user.role)}</small></div></div>
        <div class="profile-grid">${rows.map(([k, v]) => `<div><span class="caption">${esc(k)}</span><p>${esc(v)}</p></div>`).join('')}</div>
        <div style="display:grid;gap:10px;padding-top:14px;border-top:1px solid var(--border)">
          <span class="caption">Notificaciones y privacidad</span>
          <label class="check"><input type="checkbox" checked> Recordarme las entregas 24 h antes (correo y celular)</label>
          <label class="check"><input type="checkbox" checked> Avisarme cuando publiquen una nota</label>
          <label class="check"><input type="checkbox"> Resumen semanal por correo</label>
          <label class="check"><input type="checkbox" checked> Solo mis docentes pueden ver mi perfil</label>
        </div>`,
      saveText: 'Guardar preferencias',
      onSave: () => toast('Preferencias guardadas.', 'success')
    });
  }

  /**
   * Modal "Verificación en dos pasos": 1) escanear QR con app autenticadora,
   * 2) ingresar el código de 6 dígitos (demostración: acepta cualquier código de 6 dígitos).
   */
  function twoFactorModal() {
    // QR decorativo generado con una cuadrícula pseudoaleatoria fija
    const cells = Array.from({ length: 21 * 21 }, (_, i) => {
      const x = i % 21, y = Math.floor(i / 21);
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      const on = finder ? (x % 6 === 0 || y % 6 === 0 || (x % 21 > 1 && x % 21 < 5 && y % 21 > 1 && y % 21 < 5) || (x > 15 && x < 19 && y > 1 && y < 5) || (x > 1 && x < 5 && y > 15 && y < 19) || x === 20 || y === 20 || x === 14 || y === 14) : ((x * 7 + y * 13 + x * y) % 3 === 0);
      return on ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '';
    }).join('');
    modal({
      title: 'Verificación en dos pasos',
      saveText: 'Activar',
      body: `
        <p class="muted">Además de tu contraseña, te pediremos un código de tu celular al ingresar desde un equipo nuevo.</p>
        <div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
          <svg viewBox="-1 -1 23 23" width="132" height="132" style="background:#fff;border:1px solid var(--border);border-radius:12px;padding:6px" aria-label="Código QR de ejemplo">${cells}</svg>
          <ol style="margin:0;padding-left:18px;display:grid;gap:6px;font-size:var(--fs-sm)">
            <li>Instala Google Authenticator o Microsoft Authenticator.</li>
            <li>Escanea este código QR.</li>
            <li>Escribe el código de 6 dígitos que aparece.</li>
          </ol>
        </div>
        <div class="field"><label for="tfa">Código de verificación *</label>
          <input class="input" id="tfa" inputmode="numeric" maxlength="6" placeholder="000000" required style="letter-spacing:.4em;font-weight:800;font-size:18px"></div>`,
      onSave: (form) => {
        const c = form.querySelector('#tfa');
        if (!/^\d{6}$/.test(c.value)) { c.classList.add('is-invalid'); toast('El código debe tener 6 dígitos.'); return false; }
        toast('Verificación en dos pasos activada.', 'success');
      }
    });
  }

  /** Modal "Restablecer contraseña" (usuario normal). */
  function passwordModal() {
    modal({
      title: 'Restablecer contraseña',
      saveText: 'Actualizar contraseña',
      body: `
        <div class="field"><label for="pw-a">Contraseña actual *</label><input class="input" id="pw-a" type="password" required></div>
        <div class="field"><label for="pw-n">Nueva contraseña *</label><input class="input" id="pw-n" type="password" required></div>
        <div class="field"><label for="pw-c">Confirmar nueva contraseña *</label><input class="input" id="pw-c" type="password" required></div>
        <p class="muted" style="font-size:var(--fs-sm)">Mínimo 8 caracteres, con mayúsculas, minúsculas y un número.</p>`,
      onSave: (form) => {
        const n = form.querySelector('#pw-n'), c = form.querySelector('#pw-c');
        // Valida la política de contraseña definida en Seguridad
        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(n.value)) { n.classList.add('is-invalid'); toast('La nueva contraseña no cumple la política.'); return false; }
        if (n.value !== c.value) { c.classList.add('is-invalid'); toast('Las contraseñas no coinciden.'); return false; }
        toast('Contraseña actualizada.', 'success');
      }
    });
  }

  window.UI = { esc, initials, money, getUser, toast, modal, dataTable, tabs, userMenu };
})();
