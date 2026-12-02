/* ==========================================================================
   malla.js — Malla de aplicativos (un aplicativo por instituto)
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { esc, initials, getUser, toast, userMenu } = window.UI;

  // Catálogo de aplicativos. "href" vacío = aún no diseñado en esta propuesta.
  const APPS = [
    { key: 'idat', name: 'IDAT', desc: 'Instituto de tecnología: carreras de tecnología, diseño y negocios.', logo: 'assets/logos/idat-white.svg', tags: ['18 carreras', '9 sedes'] },
    { key: 'zegel', name: 'Zegel IPAE', desc: 'Instituto de negocios: administración, contabilidad y marketing.', logo: 'assets/logos/zegel-white.svg', tags: ['12 carreras', '7 sedes'], href: 'zegel/inicio.html' },
    { key: 'corriente', name: 'Corriente Alterna', desc: 'Escuela de arte y diseño: comunicación visual, moda y fotografía.', logo: 'assets/logos/corriente-white.svg', tags: ['8 carreras', '2 sedes'] },
    { key: 'its', name: 'ITS', desc: 'Instituto técnico superior: carreras técnicas y formación continua.', logo: '', tags: ['6 carreras', '3 sedes'] }
  ];

  let zegelHref = 'zegel/inicio.html';

  document.addEventListener('DOMContentLoaded', () => {
    // 1) Datos del usuario en sesión
    const user = getUser();
    const esAdmin = user.admin !== false && /administrador/i.test(user.role || 'Administrador');
    // El estudiante solo ve su instituto; el administrador ve los 4, Dirección y Otros
    const apps = esAdmin ? APPS : APPS.filter((a) => a.key === 'zegel');
    zegelHref = esAdmin ? 'zegel/admin-dashboard.html' : 'zegel/inicio.html';
    if (!esAdmin) ['dirSection'].forEach((id) => { const n = document.getElementById(id); if (n) n.hidden = true; });
    if (!esAdmin) document.getElementById('t-otros')?.closest('section')?.setAttribute('hidden', '');
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('userAvatar').textContent = initials(user.name);
    document.getElementById('hello').textContent = `Hola, ${user.name.split(' ')[0]}`;
    document.getElementById('today').textContent = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });

    // 2) Tarjetas de los institutos (ITS no tiene SVG exportado: se usa marca de texto)
    document.getElementById('apps').innerHTML = apps.map((a) => `
      <a class="app-card" data-app="${a.key}" href="${a.key === 'zegel' ? zegelHref : (a.href || '#')}" ${a.href ? '' : 'data-soon'}>
        <div class="band">${a.logo ? `<img src="${a.logo}" alt="${esc(a.name)}">` : '<span class="its-mark">its</span>'}</div>
        <div class="info">
          <h4>${esc(a.name)}</h4>
          <p>${esc(a.desc)}</p>
          <div class="meta">${a.tags.map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</div>
          <span class="go">Ingresar ${icon('arrow-right')}</span>
        </div>
      </a>`).join('');

    hydrateIcons();

    // Menú del usuario (rol Administrador → Configuración / Cerrar sesión)
    userMenu(document.getElementById('userBtn'), { ...user, email: user.email || 'aarcela@inlearning.edu.pe' }, '');
    if (!esAdmin) document.getElementById('apps').classList.replace('grid-4', 'grid-2');

    // 3) Aplicativos aún no maquetados y otros avisos
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-soon]')) { e.preventDefault(); toast('En esta propuesta solo está maquetado Zegel IPAE.'); }
      if (e.target.closest('#bell')) toast('Tienes 3 notificaciones nuevas.');
    });
  });
})();
