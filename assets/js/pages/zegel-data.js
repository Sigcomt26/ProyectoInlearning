/* ==========================================================================
   zegel-data.js — Datos académicos de ejemplo de Zegel (compartidos por
   Inicio, Mis cursos y Detalle de curso) + cálculos de notas.
   ========================================================================== */
(function () {
  'use strict';

  /** Nota mínima aprobatoria (configurable por instituto). */
  const NOTA_APROBATORIA = 13;

  /** Sistema de evaluación: peso de cada evaluación (suma 100%). */
  const EVALUACIONES = [
    { key: 'ep1', nombre: 'Evaluación permanente 1', peso: 0.15 },
    { key: 'ep2', nombre: 'Evaluación permanente 2', peso: 0.15 },
    { key: 'parcial', nombre: 'Examen parcial', peso: 0.25 },
    { key: 'ep3', nombre: 'Evaluación permanente 3', peso: 0.15 },
    { key: 'final', nombre: 'Examen final', peso: 0.30 }
  ];

  /**
   * Cursos. "notas" sigue el orden de EVALUACIONES (null = aún no rendida).
   * "asistencia" en %, "avance" en % del contenido completado.
   */
  const CURSOS = [
    { cod: 'DSI-401', nombre: 'Desarrollo de aplicaciones web', docente: 'Lucía Ramos', modalidad: 'Presencial', creditos: 4, avance: 82, asistencia: 96, horario: 'Lun y Vie · 08:00–09:30', notas: [16, 17, 15, null, null], estado: 'curso', periodo: '2026-II' },
    { cod: 'DSI-402', nombre: 'Base de datos II', docente: 'César Córdova', modalidad: 'Virtual', creditos: 4, avance: 76, asistencia: 92, horario: 'Mar y Vie · 10:00–11:30', notas: [15, 14, 16, null, null], estado: 'curso', periodo: '2026-II' },
    { cod: 'DSI-310', nombre: 'Programación orientada a objetos', docente: 'Rosa Medina', modalidad: 'Presencial', creditos: 3, avance: 68, asistencia: 100, horario: 'Vie · 19:00–20:30', notas: [18, 17, 16, null, null], estado: 'curso', periodo: '2026-II' },
    { cod: 'DSI-404', nombre: 'Ingeniería de software', docente: 'Martín Vega', modalidad: 'Semipresencial', creditos: 4, avance: 71, asistencia: 74, horario: 'Mié · 18:00–21:00', notas: [11, 12, 13, null, null], estado: 'curso', periodo: '2026-II' },
    { cod: 'EMP-205', nombre: 'Empleabilidad II', docente: 'Patricia Luna', modalidad: 'Virtual', creditos: 2, avance: 90, asistencia: 95, horario: 'Jue · 19:00–20:30', notas: [18, 19, 17, null, null], estado: 'curso', periodo: '2026-II' },
    { cod: 'DSI-301', nombre: 'Algoritmos y estructuras de datos', docente: 'Lucía Ramos', modalidad: 'Presencial', creditos: 4, avance: 100, asistencia: 94, horario: '—', notas: [15, 16, 15, 16, 16], estado: 'aprobado', periodo: '2026-I' },
    { cod: 'DSI-210', nombre: 'Redes y comunicaciones', docente: 'Jorge Rivas', modalidad: 'Virtual', creditos: 3, avance: 100, asistencia: 90, horario: '—', notas: [16, 15, 17, 16, 16], estado: 'aprobado', periodo: '2026-I' },
    { cod: 'EST-220', nombre: 'Estadística aplicada', docente: 'Ana Torres', modalidad: 'Presencial', creditos: 3, avance: 100, asistencia: 88, horario: '—', notas: [14, 13, 15, 14, 14], estado: 'aprobado', periodo: '2025-II' }
  ];

  /** Fecha de hoy en formato dd/mm/aaaa (la entrega urgente siempre vence hoy en la demo). */
  const HOY = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  /** Entregas (tareas) por curso. */
  const ENTREGAS = {
    'DSI-401': [
      { titulo: 'Proyecto: API REST con autenticación', vence: `hoy ${HOY} 23:59`, estado: 'Pendiente', urgente: true },
      { titulo: 'Maquetación responsive con HTML y CSS', vence: '14/11/2026', estado: 'Entregado', nota: 17 },
      { titulo: 'Cuestionario unidad 2', vence: '31/10/2026', estado: 'Entregado', nota: 15 }
    ],
    'DSI-404': [
      { titulo: 'Diagramas UML del sistema', vence: '03/12/2026 23:59', estado: 'Pendiente' },
      { titulo: 'Documento de requisitos (SRS)', vence: '19/11/2026', estado: 'Vencido' },
      { titulo: 'Cuestionario unidad 2', vence: '29/10/2026', estado: 'Entregado', nota: 12 }
    ]
  };
  const ENTREGAS_DEFAULT = [
    { titulo: 'Laboratorio unidad 3', vence: '04/12/2026 23:59', estado: 'Pendiente' },
    { titulo: 'Foro de discusión unidad 2', vence: '12/11/2026', estado: 'Entregado', nota: 16 }
  ];

  /* ----------------------------- Cálculos ----------------------------- */

  /** Promedio ponderado sobre las evaluaciones ya rendidas (null si ninguna). */
  function promedioParcial(c) {
    let suma = 0, pesos = 0;
    c.notas.forEach((n, i) => { if (n != null) { suma += n * EVALUACIONES[i].peso; pesos += EVALUACIONES[i].peso; } });
    return pesos ? suma / pesos : null;
  }

  /** Puntos ya acumulados sobre 20 (nota × peso de lo rendido). */
  const acumulado = (c) => c.notas.reduce((s, n, i) => s + (n == null ? 0 : n * EVALUACIONES[i].peso), 0);

  /**
   * Nota necesaria en el examen final para llegar a la nota aprobatoria,
   * suponiendo "estimadas" para las demás evaluaciones pendientes (no el final).
   * @param {object} c          Curso.
   * @param {object} estimadas  { ep3: 13, … } notas supuestas de lo pendiente.
   */
  function notaNecesariaFinal(c, estimadas = {}) {
    const iFinal = EVALUACIONES.findIndex((e) => e.key === 'final');
    let puntos = acumulado(c);
    EVALUACIONES.forEach((e, i) => {
      if (i !== iFinal && c.notas[i] == null) puntos += (estimadas[e.key] ?? NOTA_APROBATORIA) * e.peso;
    });
    return (NOTA_APROBATORIA - puntos) / EVALUACIONES[iFinal].peso;
  }

  /** Cursos en riesgo: promedio < aprobatoria o asistencia < 75%. */
  const enRiesgo = (c) => c.estado === 'curso' && ((promedioParcial(c) ?? 20) < NOTA_APROBATORIA || c.asistencia < 75);


  /* ------------- Datos añadidos tras el benchmark Trilce / Blackboard ------------- */

  /** Horario semanal (0 = lunes … 6 = domingo). */
  const HORARIO = {
    0: [{ ini: '08:00', fin: '09:30', cod: 'DSI-401', aula: 'Laboratorio 2 · Presencial' }],
    1: [{ ini: '10:00', fin: '11:30', cod: 'DSI-402', aula: 'Zoom · Virtual en vivo' }],
    2: [{ ini: '18:00', fin: '21:00', cod: 'DSI-404', aula: 'Laboratorio 5 · Semipresencial' }],
    3: [{ ini: '19:00', fin: '20:30', cod: 'EMP-205', aula: 'Zoom · Virtual en vivo' }],
    4: [
      { ini: '08:00', fin: '09:30', cod: 'DSI-401', aula: 'Laboratorio 2 · Presencial' },
      { ini: '10:00', fin: '11:30', cod: 'DSI-402', aula: 'Zoom · Virtual en vivo' },
      { ini: '19:00', fin: '20:30', cod: 'DSI-310', aula: 'Laboratorio 3 · Presencial' }
    ],
    5: [], 6: []
  };

  /** Avance de carrera (Desarrollo de Sistemas de Información: 6 ciclos). */
  const AVANCE = {
    cursos: { aprobados: 28, total: 42 },
    creditos: { aprobados: 72, total: 120 },
    ciclos: { actual: 4, total: 6 },
    etapas: [
      { nombre: 'Ciclos', estado: 'en-curso', detalle: 'IV de VI' },
      { nombre: 'Experiencias formativas', estado: 'pendiente', detalle: '0 de 3 módulos' },
      { nombre: 'Egresado', estado: 'pendiente', detalle: 'Pendiente' },
      { nombre: 'Titulado técnico', estado: 'pendiente', detalle: 'Pendiente' }
    ],
    requisitos: [
      { nombre: 'Ciclos aprobados', valor: '3 / 6', ok: false },
      { nombre: 'Experiencias formativas', valor: '0 / 3', ok: false },
      { nombre: 'Inglés básico', valor: 'Completado', ok: true }
    ]
  };

  /** Tareas pendientes agrupadas (panel lateral estilo Blackboard). */
  const TAREAS = [
    { grupo: 'vencida', cod: 'DSI-404', titulo: 'Documento de requisitos (SRS)', fecha: '19/11', hora: '23:59' },
    { grupo: 'hoy', cod: 'DSI-401', titulo: 'Proyecto: API REST con autenticación', fecha: 'Hoy', hora: '23:59' },
    { grupo: 'pronto', cod: 'DSI-402', titulo: 'Laboratorio: procedimientos almacenados', fecha: '02/12', hora: '23:59' },
    { grupo: 'pronto', cod: 'DSI-404', titulo: 'Diagramas UML del sistema', fecha: '03/12', hora: '23:59' },
    { grupo: 'pronto', cod: 'DSI-310', titulo: 'Evaluación parcial U3', fecha: '04/12', hora: '19:00' }
  ];

  /** Actividad (línea de tiempo: importante / próximo / reciente). */
  const ACTIVIDAD = [
    { grupo: 'importante', tipo: 'entrega', cod: 'DSI-404', titulo: 'Vencido: Documento de requisitos (SRS)', detalle: 'Venció el 19/11 23:59 · escribe a tu docente para regularizar', fecha: '19 nov' },
    { grupo: 'importante', tipo: 'nota', cod: 'DSI-404', titulo: 'Tu promedio está por debajo de 13', detalle: 'Promedio actual 12.2 · revisa la calculadora de nota', fecha: '25 nov' },
    { grupo: 'proximo', tipo: 'entrega', cod: 'DSI-401', titulo: 'Proyecto: API REST con autenticación', detalle: 'Vence hoy 23:59', fecha: 'Hoy' },
    { grupo: 'proximo', tipo: 'entrega', cod: 'DSI-402', titulo: 'Laboratorio: procedimientos almacenados', detalle: 'Vence el 02/12 23:59', fecha: '2 dic' },
    { grupo: 'proximo', tipo: 'examen', cod: 'DSI-310', titulo: 'Evaluación parcial U3', detalle: '04/12 19:00 · Laboratorio 3', fecha: '4 dic' },
    { grupo: 'reciente', tipo: 'nota', cod: 'DSI-401', titulo: 'Nota publicada: Examen parcial', detalle: 'Obtuviste 15', fecha: '24 nov' },
    { grupo: 'reciente', tipo: 'material', cod: 'DSI-402', titulo: 'Nuevo material: Separata unidad 4', detalle: 'PDF · 1.8 MB', fecha: '23 nov' },
    { grupo: 'reciente', tipo: 'anuncio', cod: 'DSI-404', titulo: 'Anuncio del docente', detalle: 'El examen final será el 10/12 en el horario habitual', fecha: '22 nov' }
  ];

  /** Catálogo de trámites y solicitudes del estudiante. */
  const TRAMITES_CATALOGO = [
    { id: 'cons-est', nombre: 'Constancia de estudios', costo: 35, plazo: '2 días hábiles', digital: true },
    { id: 'cons-mat', nombre: 'Constancia de matrícula', costo: 35, plazo: '2 días hábiles', digital: true },
    { id: 'record', nombre: 'Récord de notas', costo: 40, plazo: '3 días hábiles', digital: true },
    { id: 'orden', nombre: 'Constancia de orden de mérito', costo: 40, plazo: '3 días hábiles', digital: true },
    { id: 'carne', nombre: 'Duplicado de carné', costo: 25, plazo: '5 días hábiles', digital: false },
    { id: 'reincor', nombre: 'Reincorporación', costo: 120, plazo: '7 días hábiles', digital: false }
  ];
  /** Etapas del seguimiento de una solicitud. */
  const ETAPAS_TRAMITE = ['Registrada', 'Pagada', 'En proceso', 'Lista'];
  const SOLICITUDES = [
    { cod: 'SOL-2026-0481', tramite: 'Constancia de estudios', fecha: '25/11/2026', etapa: 2, entrega: 'Digital (correo)', costo: 35 },
    { cod: 'SOL-2026-0457', tramite: 'Récord de notas', fecha: '18/11/2026', etapa: 3, entrega: 'Digital (correo)', costo: 40 },
    { cod: 'SOL-2026-0312', tramite: 'Duplicado de carné', fecha: '02/10/2026', etapa: 3, entrega: 'Sede Lima Centro', costo: 25 },
    { cod: 'SOL-2026-0298', tramite: 'Constancia de matrícula', fecha: '28/11/2026', etapa: 0, entrega: 'Digital (correo)', costo: 35 }
  ];

  window.ZegelData = { NOTA_APROBATORIA, EVALUACIONES, CURSOS, ENTREGAS, ENTREGAS_DEFAULT, promedioParcial, acumulado, notaNecesariaFinal, enRiesgo,
    HORARIO, AVANCE, TAREAS, ACTIVIDAD, TRAMITES_CATALOGO, ETAPAS_TRAMITE, SOLICITUDES,
    nombreCurso: (cod) => (CURSOS.find((c) => c.cod === cod) || {}).nombre || cod };
})();
