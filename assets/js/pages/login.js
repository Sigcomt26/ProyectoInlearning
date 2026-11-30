/* ==========================================================================
   login.js — Validación del formulario de acceso (demostración, sin backend)
   ========================================================================== */
(function () {
  'use strict';

  const { hydrateIcons, icon } = window.Icons;
  const { toast, modal } = window.UI;

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();

    const form = document.getElementById('loginForm');
    const usuario = document.getElementById('usuario');
    const clave = document.getElementById('clave');
    const alertBox = document.getElementById('formAlert');
    const toggle = document.getElementById('togglePass');

    // 1) Mostrar / ocultar contraseña
    toggle.addEventListener('click', () => {
      const visible = clave.type === 'text';
      clave.type = visible ? 'password' : 'text';
      toggle.innerHTML = icon(visible ? 'eye' : 'eye-off');
      toggle.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
    });

    // 2) Marca un campo como inválido y escribe su mensaje
    function setError(input, msg) {
      input.classList.toggle('is-invalid', Boolean(msg));
      document.getElementById(input.id + 'Error').textContent = msg || '';
    }

    // 3) Limpia el error al escribir
    [usuario, clave].forEach((i) => i.addEventListener('input', () => { setError(i, ''); alertBox.classList.remove('show'); }));

    // 4) Envío: valida y redirige a la malla
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = usuario.value.trim();
      const p = clave.value;

      setError(usuario, u ? '' : 'Ingresa tu usuario.');
      setError(clave, p.length >= 4 ? '' : 'La contraseña debe tener al menos 4 caracteres.');

      if (!u || p.length < 4) { alertBox.classList.add('show'); return; }

      // Sesión de demostración: el nombre visible se arma desde el usuario
      const name = u.includes(' ') ? u : u.charAt(0).toUpperCase() + u.slice(1);
      sessionStorage.setItem('inl_user', JSON.stringify({ name, role: 'Administrador' }));
      window.location.href = 'malla.html';
    });

    // 5) Recuperar contraseña (flujo en modal)
    document.getElementById('forgot').addEventListener('click', (e) => {
      e.preventDefault();
      modal({
        title: 'Recuperar contraseña',
        body: `
          <p class="muted">Te enviaremos un enlace a tu correo institucional para restablecer tu contraseña.</p>
          <div class="field">
            <label for="rcorreo">Correo institucional</label>
            <input class="input" id="rcorreo" type="email" placeholder="usuario@inlearning.edu.pe" required>
          </div>`,
        saveText: 'Enviar enlace',
        onSave: () => toast('Enlace enviado. Revisa tu bandeja de entrada.', 'success')
      });
    });
  });
})();
