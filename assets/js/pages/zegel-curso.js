/* ==========================================================================
   zegel-curso.js — Detalle del curso: contenido, entregas, notas con
   calculadora "¿Qué nota necesito?" y anuncios del docente.
   ========================================================================== */
(function () {
  'use strict';

  const { icon, hydrateIcons } = window.Icons;
  const { esc, initials, toast, modal } = window.UI;
  const D = window.ZegelData;

  // Curso desde ?cod=…; si no existe, el primero en curso
  const cod = new URLSearchParams(location.search).get('cod');
  const curso = D.CURSOS.find((c) => c.cod === cod) || D.CURSOS[0];
  const entregas = (D.ENTREGAS[curso.cod] || D.ENTREGAS_DEFAULT).map((e) => ({ ...e }));

  /* ------------------------------ Cabecera ------------------------------ */
  function renderHero() {
    const prom = D.promedioParcial(curso);
    document.getElementById('crumb').textContent = curso.nombre;
    document.title = `${curso.nombre} · Zegel IPAE`;
    document.getElementById('hero').innerHTML = `
      <div class="ch-main">
        <span class="caption" style="color:rgba(255,255,255,.6)">${esc(curso.cod)} · ${esc(curso.periodo)}</span>
        <h2>${esc(curso.nombre)}</h2>
        <div class="ch-meta">
          <span>${icon('user')} ${esc(curso.docente)}</span>
          <span>${icon('layers')} ${esc(curso.modalidad)}</span>
          <span>${icon('clock')} ${esc(curso.horario)}</span>
          <span>${icon('graduation')} ${curso.creditos} créditos</span>
        </div>
      </div>
      <div class="ch-stats">
        <div><small>Promedio</small><strong>${prom.toFixed(1)}</strong></div>
        <div><small>Asistencia</small><strong>${curso.asistencia}%</strong></div>
        <div><small>Avance</small><strong>${curso.avance}%</strong></div>
      </div>`;
  }

  /* ------------------------------ Contenido ------------------------------ */
  function renderContenido() {
    const unidades = ['Fundamentos y entorno de desarrollo', 'Diseño y modelado', 'Implementación y pruebas', 'Proyecto integrador'];
    const hechas = Math.round((curso.avance / 100) * unidades.length);
    document.getElementById('p-contenido').innerHTML = `
      <div class="grid grid-2-1">
        <div class="stack" style="gap:10px">
          ${unidades.map((u, i) => `
            <div class="unit ${i < hechas ? 'done' : ''}">
              <span class="num">${i < hechas ? icon('check') : i + 1}</span>
              <div class="txt"><strong>Unidad ${i + 1}: ${esc(u)}</strong>
                <small>Semanas ${i * 4 + 1}–${i * 4 + 4} · ${i < hechas ? 'Completada' : i === hechas ? 'En progreso' : 'Por iniciar'}</small></div>
              ${i === hechas ? '<span class="badge warning">Actual</span>' : ''}
              <button class="icon-btn" type="button" data-soon aria-label="Abrir unidad">${icon('chevron-right')}</button>
            </div>`).join('')}
        </div>
        <div class="card"><div class="card-head"><h4>Materiales</h4></div><div class="card-body todo">
          ${[['file', 'Sílabo del curso', 'PDF · 420 KB'], ['video', 'Grabación clase semana 13', 'Video · 1 h 24 min'], ['file', 'Separata unidad 4', 'PDF · 1.8 MB']].map(([ic, t, s]) => `
            <div class="todo-item"><span class="ic">${icon(ic)}</span><div class="txt"><strong>${t}</strong><small>${s}</small></div>
            <button class="icon-btn" type="button" data-soon aria-label="Descargar">${icon('download')}</button></div>`).join('')}
        </div></div>
      </div>`;
  }

  /* ------------------------------ Entregas ------------------------------ */
  function renderEntregas() {
    const badge = (e) => e.estado === 'Entregado' ? 'success' : e.estado === 'Vencido' ? 'error' : 'warning';
    document.getElementById('p-entregas').innerHTML = `
      <div class="table-card"><div class="table-scroll"><table class="data">
        <thead><tr><th>Actividad</th><th>Vence</th><th>Estado</th><th class="txt-right">Nota</th><th class="txt-center">Acción</th></tr></thead>
        <tbody>${entregas.map((e, i) => `
          <tr>
            <td><strong>${esc(e.titulo)}</strong>${e.urgente && e.estado === 'Pendiente' ? ' <span class="badge error">Vence pronto</span>' : ''}</td>
            <td>${esc(e.vence)}</td>
            <td><span class="badge ${badge(e)}">${esc(e.estado)}</span></td>
            <td class="txt-right">${e.nota ?? '—'}</td>
            <td class="txt-center">${e.estado === 'Pendiente'
              ? `<button class="btn btn-primary btn-sm" type="button" data-upload="${i}">${icon('download')} Subir entrega</button>`
              : e.estado === 'Vencido' ? '<span class="muted">Fuera de plazo</span>' : '<span class="muted">Enviado</span>'}</td>
          </tr>`).join('')}</tbody>
      </table></div></div>`;
  }

  /** Modal de entrega (simulado). */
  function upload(i) {
    const e = entregas[i];
    modal({
      title: `Subir entrega · ${e.titulo}`,
      saveText: 'Enviar entrega',
      body: `
        <div class="field"><label for="u-file">Archivo *</label><input class="input" id="u-file" type="file" required style="padding-top:10px"></div>
        <div class="field"><label for="u-com">Comentario para el docente</label><textarea class="input" id="u-com" rows="3" style="padding:10px 14px"></textarea></div>
        <p class="muted" style="font-size:var(--fs-sm)">Formatos: PDF, DOCX, XLSX · máx. 20 MB · vence ${esc(e.vence)}</p>`,
      onSave: () => { e.estado = 'Entregado'; renderEntregas(); hydrateIcons(); toast('Entrega enviada correctamente.', 'success'); }
    });
  }

  /* ------------------------ Notas + calculadora ------------------------ */
  function renderNotas() {
    const iFinal = D.EVALUACIONES.findIndex((e) => e.key === 'final');
    // Evaluaciones pendientes distintas al final: se estiman con un deslizador
    const pendientes = D.EVALUACIONES.map((e, i) => ({ ...e, i })).filter((e) => curso.notas[e.i] == null && e.i !== iFinal);
    const finalRendido = curso.notas[iFinal] != null;

    document.getElementById('p-notas').innerHTML = `
      <div class="grid grid-2-1">
        <div class="table-card"><div class="table-scroll"><table class="data">
          <thead><tr><th>Evaluación</th><th class="txt-right">Peso</th><th class="txt-right">Nota</th><th class="txt-right">Aporte</th></tr></thead>
          <tbody>
            ${D.EVALUACIONES.map((e, i) => { const n = curso.notas[i]; return `
              <tr><td>${esc(e.nombre)}</td><td class="txt-right">${Math.round(e.peso * 100)}%</td>
                <td class="txt-right">${n == null ? '<span class="badge neutral">Pendiente</span>' : `<strong>${n}</strong>`}</td>
                <td class="txt-right">${n == null ? '—' : (n * e.peso).toFixed(2)}</td></tr>`; }).join('')}
            <tr><td><strong>Acumulado</strong></td><td></td><td></td><td class="txt-right"><strong>${D.acumulado(curso).toFixed(2)} / 20</strong></td></tr>
          </tbody>
        </table></div></div>

        <div class="card calc">
          <div class="card-head"><h4>${icon('chart')} ¿Qué nota necesito?</h4></div>
          <div class="card-body" style="display:grid;gap:16px">
            ${finalRendido ? '<p class="muted">Curso cerrado: todas las evaluaciones están calificadas.</p>' : `
            ${pendientes.map((e) => `
              <div class="field">
                <label for="s-${e.key}">Si saco en ${esc(e.nombre)}: <output id="o-${e.key}">${D.NOTA_APROBATORIA}</output></label>
                <input type="range" min="0" max="20" step="1" value="${D.NOTA_APROBATORIA}" id="s-${e.key}" data-est="${e.key}" class="range">
              </div>`).join('')}
            <div class="calc-result" id="needOut"></div>
            <hr style="border:0;border-top:1px solid var(--border);margin:0">
            <div class="field">
              <label for="s-final">Y si saco en el examen final: <output id="o-final">14</output></label>
              <input type="range" min="0" max="20" step="1" value="14" id="s-final" class="range">
            </div>
            <div class="calc-final" id="finalOut"></div>`}
          </div>
        </div>
      </div>`;

    if (finalRendido) return;

    // Recalcula con los valores de los deslizadores
    const calc = () => {
      const est = {};
      document.querySelectorAll('#p-notas [data-est]').forEach((r) => {
        est[r.dataset.est] = Number(r.value);
        document.getElementById('o-' + r.dataset.est).textContent = r.value;
      });
      const need = D.notaNecesariaFinal(curso, est);
      const box = document.getElementById('needOut');
      box.className = 'calc-result ' + (need <= 0 ? 'ok' : need > 20 ? 'bad' : need >= 14 ? 'warn' : 'ok');
      box.innerHTML = need <= 0
        ? `${icon('check')}<div><strong>¡Ya aprobaste!</strong><small>Con esas notas superas el ${D.NOTA_APROBATORIA} aunque no rindas el final.</small></div>`
        : need > 20
          ? `${icon('alert')}<div><strong>No alcanza con el final</strong><small>Conversa con tu docente sobre opciones de recuperación.</small></div>`
          : `<span class="big">${need.toFixed(1)}</span><div><strong>Nota mínima en el examen final</strong><small>para aprobar con ${D.NOTA_APROBATORIA}</small></div>`;

      // Simulación del promedio final
      const f = Number(document.getElementById('s-final').value);
      document.getElementById('o-final').textContent = f;
      let total = D.acumulado(curso) + f * D.EVALUACIONES[iFinal].peso;
      D.EVALUACIONES.forEach((e, i) => { if (i !== iFinal && curso.notas[i] == null) total += (est[e.key] ?? 0) * e.peso; });
      const ok = total >= D.NOTA_APROBATORIA - 0.5; // Redondeo: 12.5 → 13
      document.getElementById('finalOut').innerHTML = `Promedio final estimado: <strong>${total.toFixed(1)}</strong>${ok && total < D.NOTA_APROBATORIA ? ` <small class="muted">(se redondea a ${D.NOTA_APROBATORIA})</small>` : ''} <span class="badge ${ok ? 'success' : 'error'}">${ok ? 'Aprobado' : 'Desaprobado'}</span>`;
    };
    document.getElementById('p-notas').addEventListener('input', calc);
    calc();
  }

  /* ------------------------------ Anuncios ------------------------------ */
  function renderAnuncios() {
    const posts = [
      ['27/11/2026', 'Recordatorio: el examen final será el 10/12 en el horario habitual. Repasen las unidades 3 y 4.'],
      ['20/11/2026', 'Ya están publicadas las notas del examen parcial. Pueden revisar su prueba en la próxima clase.']
    ];
    document.getElementById('p-anuncios').innerHTML = `<div class="stack" style="gap:12px">${posts.map(([f, t]) => `
      <article class="card"><div class="card-body" style="display:flex;gap:12px">
        <span class="avatar">${esc(initials(curso.docente))}</span>
        <div><strong>${esc(curso.docente)}</strong> <small class="muted">· ${f}</small><p style="margin-top:4px">${esc(t)}</p></div>
      </div></article>`).join('')}</div>`;
  }

  /* ---------------------- Tabs sincronizadas con #hash ---------------------- */
  function showTab(key) {
    const valid = ['contenido', 'entregas', 'notas', 'anuncios'];
    const k = valid.includes(key) ? key : 'contenido';
    document.querySelectorAll('#tabs .tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === k));
    document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== k; });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHero();
    renderContenido();
    renderEntregas();
    renderNotas();
    renderAnuncios();
    hydrateIcons();

    document.querySelectorAll('#tabs .tab').forEach((t) => t.addEventListener('click', () => { history.replaceState(null, '', '#' + t.dataset.tab); showTab(t.dataset.tab); }));
    showTab(location.hash.replace('#', ''));

    // Acciones: subir entrega
    document.getElementById('p-entregas').addEventListener('click', (e) => {
      const b = e.target.closest('[data-upload]');
      if (b) upload(Number(b.dataset.upload));
    });
  });
})();
