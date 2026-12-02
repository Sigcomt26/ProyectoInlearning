/* ==========================================================================
   shell.js — Esqueleto de aplicación inspirado en SigOne (apps-layout):
   sidebar oscura con submenú + header con menús principales, campana,
   usuario, acceso a la malla y cerrar sesión.

   Cada página declara en <body>:
     data-app   → clave de APPS (zegel, seguridad…)
     data-menu  → menú superior activo
     data-page  → ítem de sidebar activo (o se usa el #hash de la URL)
     data-root  → ruta relativa a la raíz del prototipo (ej. "../")
   y su contenido dentro de <main class="main" id="main">.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, initials, getUser, toast, userMenu } = window.UI;

  /* ---------------- Navegación por aplicativo (como apps-navigation.ts) ---------------- */
  const APPS = {
    // Instituto de ejemplo: Zegel IPAE (vista del estudiante + sus mantenedores)
    zegel: {
      title: 'Zegel IPAE',
      subtitle: 'Campus virtual',
      logo: 'assets/logos/zegel-white.svg',
      // Usuario normal (estudiante): su menú muestra Ver perfil / Restablecer contraseña / Cerrar sesión
      user: { name: 'Camila Gutiérrez', role: 'Estudiante · Desarrollo de Sistemas', admin: false, email: 'cgutierrez@zegel.edu.pe', code: 'Z2024-11873', career: 'Desarrollo de Sistemas de Información · IV ciclo', campus: 'Lima Centro', phone: '987 654 321' },
      menus: [
        { key: 'inicio', label: 'Inicio', href: 'inicio.html', items: [
          { page: 'inicio', label: 'Mi resumen', icon: 'home', href: 'inicio.html' },
          { page: 'actividad', label: 'Actividad', icon: 'bell', href: 'actividad.html' },
          { label: 'Calendario', icon: 'calendar' }
        ] },
        { key: 'academico', label: 'Académico', href: 'cursos.html', items: [
          { page: 'cursos', label: 'Mis cursos', icon: 'book', href: 'cursos.html' },
          { label: 'Horario', icon: 'clock' },
          { label: 'Notas', icon: 'chart' },
          { label: 'Biblioteca', icon: 'layers' }
        ] },
        { key: 'pagos', label: 'Pagos y trámites', href: 'pagos.html', items: [
          { page: 'pagos', label: 'Pagos', icon: 'wallet', href: 'pagos.html' },
          { page: 'tramites', label: 'Trámites', icon: 'file', href: 'tramites.html' },
          { label: 'Certificados', icon: 'award' }
        ] }
      ]
    },

    // Zegel · rol Administrador: gestión académica inspirada en Smart (programación, matrícula, descuentos)
    'zegel-admin': {
      title: 'Zegel IPAE',
      subtitle: 'Gestión académica',
      logo: 'assets/logos/zegel-white.svg',
      user: null, // usuario de la sesión (Administrador)
      dashGeneral: true, // ícono al dashboard general de dirección
      menus: [
        { key: 'dashboard', label: 'Dashboard', href: 'admin-dashboard.html', items: [
          { page: 'admin-dashboard', label: 'Resumen del instituto', icon: 'chart', href: 'admin-dashboard.html' },
          { label: 'Dashboard general', icon: 'grid', href: '@root dashboard.html' }
        ] },
        { key: 'programacion', label: 'Programación', href: 'programacion.html#promociones', items: [
          { view: 'promociones', label: 'Promociones', icon: 'layers', href: 'programacion.html#promociones' },
          { view: 'secciones', label: 'Secciones', icon: 'users', href: 'programacion.html#secciones' },
          { view: 'horarios', label: 'Horarios', icon: 'clock', href: 'programacion.html#horarios' }
        ] },
        { key: 'matricula', label: 'Matrícula', href: 'matricula.html#bandeja', items: [
          { view: 'bandeja', label: 'Bandeja de matrícula', icon: 'task', href: 'matricula.html#bandeja' },
          { view: 'tramites', label: 'Trámites académicos', icon: 'file', href: 'matricula.html#tramites' }
        ] },
        { key: 'descuentos', label: 'Descuentos', href: 'descuentos.html#reglas', items: [
          { view: 'reglas', label: 'Reglas de descuento', icon: 'award', href: 'descuentos.html#reglas' },
          { view: 'simulador', label: 'Simulador', icon: 'card', href: 'descuentos.html#simulador' }
        ] },
        { key: 'config', label: 'Configuración', href: 'configuracion.html#productos', items: [
          { view: 'productos', label: 'Productos y divisiones', icon: 'graduation', href: 'configuracion.html#productos' },
          { view: 'curriculos', label: 'Currículos (malla)', icon: 'book', href: 'configuracion.html#curriculos' },
          { view: 'periodos', label: 'Periodos y sedes', icon: 'calendar', href: 'configuracion.html#periodos' }
        ] }
      ]
    },

    // Configuración general de InLearning: solo Seguridad (Intranet opcional)
    seguridad: {
      title: 'Configuración',
      subtitle: 'InLearning Escuelas',
      wordmark: true,
      user: null, // Usa el usuario de la sesión (administrador)
      menus: [
        { key: 'seguridad', label: 'Seguridad', href: 'seguridad.html#usuarios', items: [
          { view: 'usuarios', label: 'Usuarios', icon: 'users', href: 'seguridad.html#usuarios' },
          { view: 'roles', label: 'Roles y perfiles', icon: 'shield', href: 'seguridad.html#roles' },
          { view: 'accesos', label: 'Accesos por aplicativo', icon: 'grid', href: 'seguridad.html#accesos' },
          { view: 'politicas', label: 'Políticas de contraseña', icon: 'key', href: 'seguridad.html#politicas' },
          { view: 'auditoria', label: 'Auditoría', icon: 'history', href: 'seguridad.html#auditoria' }
        ] },
        { key: 'intranet', label: 'Intranet', tag: 'Opcional', items: [] }
      ]
    }
  };

  /* ------------------------------- Render ------------------------------- */
  function render() {
    const body = document.body;
    const app = APPS[body.dataset.app];
    const main = document.getElementById('main');
    if (!app || !main) return;

    const root = body.dataset.root || '';
    const user = app.user || getUser();
    const menu = app.menus.find((m) => m.key === body.dataset.menu) || app.menus[0];

    // Marca de la sidebar: logo del instituto o wordmark InLearning
    const brand = app.wordmark
      ? `<span class="inl-wordmark on-dark"><span class="mark">in</span></span>`
      : `<img src="${root}${app.logo}" alt="${esc(app.title)}">`;

    const shell = document.createElement('div');
    shell.className = 'shell';
    shell.innerHTML = `
      <aside class="sidebar" aria-label="Navegación secundaria">
        <div class="sidebar-brand">
          ${brand}
          <div class="brand-text"><strong>${esc(app.title)}</strong><small>${esc(app.subtitle)}</small></div>
        </div>
        <div class="sidebar-section">${esc(menu.label)}</div>
        <nav class="sidebar-nav">
          ${menu.items.map((it) => `
            <a class="sidebar-link" ${it.href ? `href="${it.href.replace('@root ', root)}"` : 'href="#" data-soon'} data-tone="${it.tone || ''}" data-page="${it.page || ''}" data-view="${it.view || ''}" title="${esc(it.label)}">
              ${icon(it.icon)}<span>${esc(it.label)}</span>
            </a>`).join('')}
        </nav>
        <div class="sidebar-foot">
          <a class="sidebar-link" href="${root}malla.html" title="Volver a la malla">${icon('grid')}<span>Volver a la malla</span></a>
        </div>
      </aside>

      <div class="content">
        <header class="topbar">
          <div class="topbar-left">
            <button class="icon-btn" type="button" data-toggle aria-label="Abrir o cerrar menú lateral">${icon('menu')}</button>
            <nav class="top-menu" aria-label="Navegación principal">
              ${app.menus.map((m) => `
                <a href="${m.href || '#'}" ${m.href ? '' : 'data-soon'} class="${m.key === menu.key ? 'active' : ''}">
                  ${esc(m.label)}${m.tag ? `<span class="tag">${esc(m.tag)}</span>` : ''}
                </a>`).join('')}
            </nav>
          </div>
          <div class="topbar-right">
            ${app.dashGeneral ? `<a class="icon-btn" href="${root}dashboard.html" title="Dashboard general de dirección" aria-label="Dashboard general de dirección">${icon('chart')}</a>` : ''}
            <a class="icon-btn" href="${root}malla.html" title="Malla de aplicativos" aria-label="Malla de aplicativos">${icon('grid')}</a>
            <button class="icon-btn" type="button" data-soon aria-label="Notificaciones">${icon('bell')}<span class="dot">3</span></button>
            <button class="user-chip" type="button" data-user-menu aria-label="Menú de usuario">
              <span class="avatar">${esc(initials(user.name))}</span>
              <span class="who"><strong>${esc(user.name)}</strong><small>${esc(user.role)}</small></span>
              ${icon('chevron-down')}
            </button>
          </div>
        </header>
      </div>`;

    // Mover el <main> de la página dentro del shell
    shell.querySelector('.content').appendChild(main);
    body.prepend(shell);
    hydrateIcons(main);

    markActive(shell);
    bindEvents(shell);
    // Menú desplegable del usuario según su rol
    userMenu(shell.querySelector('[data-user-menu]'), user, root);
  }

  /** Marca el ítem activo de la sidebar según data-page o el #hash actual. */
  function markActive(shell) {
    const page = document.body.dataset.page;
    const view = location.hash.replace('#', '');
    const links = [...shell.querySelectorAll('.sidebar-nav .sidebar-link')];
    links.forEach((a) => a.classList.remove('active'));
    const hit = links.find((a) => (view && a.dataset.view === view) || (page && a.dataset.page === page))
      || links.find((a) => a.dataset.view); // Primera vista por defecto
    if (hit) hit.classList.add('active');
  }

  function bindEvents(shell) {
    // Sidebar minimizable: recuerda la preferencia del usuario; si no hay,
    // se minimiza sola en pantallas medianas (< 1280 px)
    // Sidebar auto-ocultable:
    //  - Por defecto se oculta sola (queda una barra de íconos) y se despliega
    //    al pasar el mouse por encima, sin mover el contenido.
    //  - El botón ☰ la deja fija abierta (o la vuelve a ocultar); se recuerda.
    //  - En móvil (≤ 640 px) se abre como panel con fondo oscuro.
    const KEY = 'inl_sidebar_fija';
    const isMobile = () => window.matchMedia('(max-width: 640px)').matches;
    let fija = false;
    try { fija = localStorage.getItem(KEY) === '1'; } catch { /* sin almacenamiento */ }
    const toggleBtn = shell.querySelector('[data-toggle]');
    const applyMode = () => {
      shell.classList.toggle('collapsed', !isMobile() && !fija);
      toggleBtn.title = fija ? 'Ocultar menú lateral' : 'Fijar menú lateral abierto';
    };
    applyMode();
    window.addEventListener('resize', applyMode);

    // Fondo oscuro para cerrar el panel en móvil
    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    shell.appendChild(backdrop);
    backdrop.addEventListener('click', () => shell.classList.remove('mobile-open'));

    toggleBtn.addEventListener('click', () => {
      if (isMobile()) { shell.classList.toggle('mobile-open'); return; }
      fija = !fija;
      try { localStorage.setItem(KEY, fija ? '1' : '0'); } catch { /* sin almacenamiento */ }
      applyMode();
    });

    // Enlaces aún no diseñados: avisan en lugar de navegar
    shell.addEventListener('click', (e) => {
      const soon = e.target.closest('[data-soon]');
      if (soon) { e.preventDefault(); toast('Pantalla fuera del alcance de esta propuesta.'); }
      if (e.target.closest('.sidebar-link') && !soon) shell.classList.remove('mobile-open');
    });

    // Las vistas por #hash actualizan el ítem activo sin recargar
    window.addEventListener('hashchange', () => markActive(shell));
  }

  document.addEventListener('DOMContentLoaded', render);
  window.Shell = { APPS };
})();
