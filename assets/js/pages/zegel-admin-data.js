/* ==========================================================================
   zegel-admin-data.js — Datos de ejemplo del administrador de Zegel IPAE.
   Modelo inspirado en Smart: División → Producto → Currículo → Promoción
   (periodo + producto + currículo + ciclo + sede) → Sección → Horario.
   ========================================================================== */
(function () {
  'use strict';

  const PERIODO_ACTUAL = '2026-II';

  const DIVISIONES = ['Carreras', 'Extensión', 'Talleres', 'Programa libre'];

  const PRODUCTOS = [
    { codigo: 'DSI', nombre: 'Desarrollo de sistemas de información', division: 'Carreras', curriculo: 'Currículo 2025 v2', duracion: '3 años · 6 ciclos', modalidad: 'Presencial / Virtual', certificacion: 'Sí', estado: 'Activo' },
    { codigo: 'CON', nombre: 'Contabilidad', division: 'Carreras', curriculo: 'Currículo 2024 v3', duracion: '3 años · 6 ciclos', modalidad: 'Presencial / Virtual', certificacion: 'Sí', estado: 'Activo' },
    { codigo: 'ADM', nombre: 'Administración de empresas', division: 'Carreras', curriculo: 'Currículo 2024 v1', duracion: '3 años · 6 ciclos', modalidad: 'Presencial / Virtual', certificacion: 'Sí', estado: 'Activo' },
    { codigo: 'MKT', nombre: 'Marketing', division: 'Carreras', curriculo: 'Currículo 2025 v1', duracion: '3 años · 6 ciclos', modalidad: 'Presencial', certificacion: 'Sí', estado: 'Activo' },
    { codigo: 'LOG', nombre: 'Logística', division: 'Carreras', curriculo: 'Currículo 2023 v2', duracion: '3 años · 6 ciclos', modalidad: 'Semipresencial', certificacion: 'No', estado: 'Activo' },
    { codigo: 'XLS', nombre: 'Excel empresarial', division: 'Extensión', curriculo: 'Plan 2026', duracion: '8 semanas', modalidad: 'Virtual', certificacion: 'No', estado: 'Activo' },
    { codigo: 'PBI', nombre: 'Power BI para negocios', division: 'Talleres', curriculo: 'Plan 2026', duracion: '4 semanas', modalidad: 'Virtual', certificacion: 'No', estado: 'Activo' },
    { codigo: 'GTH', nombre: 'Gestión del talento humano', division: 'Carreras', curriculo: 'Currículo 2022 v1', duracion: '3 años · 6 ciclos', modalidad: 'Virtual', certificacion: 'Sí', estado: 'Inactivo' }
  ];

  const PERIODOS = [
    { codigo: '2027-I', inicio: '23/03/2027', fin: '18/07/2027', matricula: '01/02 – 20/03', estado: 'Programado' },
    { codigo: '2026-II', inicio: '18/08/2026', fin: '13/12/2026', matricula: '01/07 – 15/08', estado: 'En curso' },
    { codigo: '2026-I', inicio: '23/03/2026', fin: '19/07/2026', matricula: '02/02 – 20/03', estado: 'Cerrado' },
    { codigo: '2025-II', inicio: '18/08/2025', fin: '14/12/2025', matricula: '01/07 – 15/08', estado: 'Cerrado' }
  ];
  const SEDES = [
    { codigo: 'LCE', nombre: 'Lima Centro', distrito: 'Cercado de Lima', aulas: 42, estado: 'Activo' },
    { codigo: 'IND', nombre: 'Independencia', distrito: 'Independencia', aulas: 36, estado: 'Activo' },
    { codigo: 'SJL', nombre: 'San Juan de Lurigancho', distrito: 'SJL', aulas: 30, estado: 'Activo' },
    { codigo: 'ATE', nombre: 'Ate', distrito: 'Ate', aulas: 28, estado: 'Activo' },
    { codigo: 'SMP', nombre: 'San Miguel', distrito: 'San Miguel', aulas: 24, estado: 'Activo' },
    { codigo: 'ARE', nombre: 'Arequipa', distrito: 'Arequipa', aulas: 22, estado: 'Activo' },
    { codigo: 'CHI', nombre: 'Chiclayo', distrito: 'Chiclayo', aulas: 20, estado: 'Inactivo' }
  ];

  /* Currículo DSI: [código, nombre, ciclo, créditos, prerrequisitos[], correquisito?] */
  const MALLA_DSI = [
    ['DSI-101', 'Fundamentos de programación', 1, 4, []], ['MAT-101', 'Matemática aplicada', 1, 3, []],
    ['COM-101', 'Comunicación efectiva', 1, 2, []], ['TIC-101', 'Ofimática avanzada', 1, 2, []],
    ['DSI-201', 'Estructuras de datos', 2, 4, ['DSI-101']], ['DSI-210', 'Base de datos I', 2, 4, ['DSI-101']],
    ['EST-220', 'Estadística descriptiva', 2, 3, ['MAT-101']], ['COM-201', 'Redacción técnica', 2, 2, ['COM-101']],
    ['DSI-301', 'Análisis de sistemas', 3, 4, ['DSI-210']], ['DSI-310', 'Programación orientada a objetos', 3, 4, ['DSI-201']],
    ['DSI-320', 'Redes y comunicaciones', 3, 3, []], ['EMP-105', 'Empleabilidad I', 3, 2, []],
    ['DSI-401', 'Desarrollo de aplicaciones web', 4, 4, ['DSI-310']], ['DSI-402', 'Base de datos II', 4, 4, ['DSI-210']],
    ['DSI-404', 'Ingeniería de software', 4, 4, ['DSI-301']], ['EMP-205', 'Empleabilidad II', 4, 2, ['EMP-105']],
    ['DSI-501', 'Desarrollo de aplicaciones móviles', 5, 4, ['DSI-401']], ['DSI-502', 'Arquitectura de software', 5, 4, ['DSI-404']],
    ['DSI-503', 'Calidad y pruebas de software', 5, 3, ['DSI-404']], ['DSI-510', 'Proyecto de sistemas I', 5, 3, ['DSI-401', 'DSI-402']],
    ['DSI-601', 'Cloud y DevOps', 6, 4, ['DSI-502']], ['DSI-610', 'Proyecto de sistemas II', 6, 4, ['DSI-510']],
    ['DSI-620', 'Prácticas profesionales', 6, 6, ['DSI-510']]
  ].map(([codigo, nombre, ciclo, creditos, req]) => ({ codigo, nombre, ciclo, creditos, req }));
  const CERTIFICACIONES = { 2: 'Auxiliar técnico en sistemas', 4: 'Programador de aplicaciones', 6: 'Profesional técnico' };

  /* Promociones: periodo + producto + currículo + ciclo + sede */
  const PROMOCIONES = [
    { codigo: 'DSI-2026II-LCE-I', periodo: '2026-II', producto: 'DSI', curriculo: '2025 v2', ciclo: 'I', sede: 'Lima Centro', secciones: 4, cupo: 160, matriculados: 148, estado: 'En curso' },
    { codigo: 'DSI-2026II-LCE-III', periodo: '2026-II', producto: 'DSI', curriculo: '2025 v2', ciclo: 'III', sede: 'Lima Centro', secciones: 3, cupo: 120, matriculados: 104, estado: 'En curso' },
    { codigo: 'DSI-2026II-IND-IV', periodo: '2026-II', producto: 'DSI', curriculo: '2025 v2', ciclo: 'IV', sede: 'Independencia', secciones: 2, cupo: 80, matriculados: 71, estado: 'En curso' },
    { codigo: 'CON-2026II-LCE-I', periodo: '2026-II', producto: 'CON', curriculo: '2024 v3', ciclo: 'I', sede: 'Lima Centro', secciones: 5, cupo: 200, matriculados: 187, estado: 'En curso' },
    { codigo: 'ADM-2026II-SJL-II', periodo: '2026-II', producto: 'ADM', curriculo: '2024 v1', ciclo: 'II', sede: 'San Juan de Lurigancho', secciones: 3, cupo: 120, matriculados: 96, estado: 'En curso' },
    { codigo: 'MKT-2026II-ATE-III', periodo: '2026-II', producto: 'MKT', curriculo: '2025 v1', ciclo: 'III', sede: 'Ate', secciones: 2, cupo: 80, matriculados: 58, estado: 'En curso' },
    { codigo: 'XLS-2027I-VIR-I', periodo: '2027-I', producto: 'XLS', curriculo: 'Plan 2026', ciclo: 'Único', sede: 'Virtual', secciones: 6, cupo: 240, matriculados: 38, estado: 'Abierta' },
    { codigo: 'DSI-2027I-LCE-I', periodo: '2027-I', producto: 'DSI', curriculo: '2025 v2', ciclo: 'I', sede: 'Lima Centro', secciones: 4, cupo: 160, matriculados: 22, estado: 'Abierta' },
    { codigo: 'CON-2027I-LCE-I', periodo: '2027-I', producto: 'CON', curriculo: '2024 v3', ciclo: 'I', sede: 'Lima Centro', secciones: 0, cupo: 0, matriculados: 0, estado: 'Borrador' }
  ];

  const TURNOS = ['Mañana (07:00 – 12:20)', 'Tarde (13:00 – 18:20)', 'Noche (18:30 – 22:30)'];
  const SECCIONES = [
    { codigo: 'DSI-LCE-I-A', promocion: 'DSI-2026II-LCE-I', turno: TURNOS[0], aula: 'Lab. 3', cupo: 40, matriculados: 38, tutor: 'Luis Paredes' },
    { codigo: 'DSI-LCE-I-B', promocion: 'DSI-2026II-LCE-I', turno: TURNOS[0], aula: 'Lab. 4', cupo: 40, matriculados: 40, tutor: 'Karina Soto' },
    { codigo: 'DSI-LCE-I-C', promocion: 'DSI-2026II-LCE-I', turno: TURNOS[1], aula: 'Aula 214', cupo: 40, matriculados: 36, tutor: 'Marco Villanueva' },
    { codigo: 'DSI-LCE-I-D', promocion: 'DSI-2026II-LCE-I', turno: TURNOS[2], aula: 'Aula 301', cupo: 40, matriculados: 34, tutor: 'Rosa Quispe' },
    { codigo: 'DSI-LCE-III-A', promocion: 'DSI-2026II-LCE-III', turno: TURNOS[0], aula: 'Lab. 2', cupo: 40, matriculados: 37, tutor: 'Jorge Ríos' },
    { codigo: 'DSI-LCE-III-B', promocion: 'DSI-2026II-LCE-III', turno: TURNOS[2], aula: 'Lab. 1', cupo: 40, matriculados: 35, tutor: 'Elena Cárdenas' },
    { codigo: 'DSI-IND-IV-A', promocion: 'DSI-2026II-IND-IV', turno: TURNOS[1], aula: 'Lab. 1', cupo: 40, matriculados: 36, tutor: 'Pedro Alva' },
    { codigo: 'DSI-IND-IV-B', promocion: 'DSI-2026II-IND-IV', turno: TURNOS[2], aula: 'Lab. 2', cupo: 40, matriculados: 35, tutor: 'Pedro Alva' }
  ];

  // Horario por sección (se asigna a la sección por ciclo): día 0 = lunes
  const HORARIO = {
    'DSI-LCE-I-A': [
      { d: 0, h: '07:00', f: '09:30', c: 'Fundamentos de programación', a: 'Lab. 3' }, { d: 0, h: '09:45', f: '12:15', c: 'Matemática aplicada', a: 'Aula 110' },
      { d: 1, h: '07:00', f: '09:30', c: 'Ofimática avanzada', a: 'Lab. 3' }, { d: 2, h: '07:00', f: '09:30', c: 'Fundamentos de programación', a: 'Lab. 3' },
      { d: 2, h: '09:45', f: '12:15', c: 'Comunicación efectiva', a: 'Aula 110' }, { d: 3, h: '07:00', f: '09:30', c: 'Matemática aplicada', a: 'Aula 110' },
      { d: 4, h: '07:00', f: '09:30', c: 'Ofimática avanzada', a: 'Lab. 3' }, { d: 5, h: '07:00', f: '12:15', c: 'Taller de fundamentos (tutoría)', a: 'Lab. 3' }
    ],
    'DSI-IND-IV-A': [
      { d: 0, h: '13:00', f: '16:00', c: 'Desarrollo de aplicaciones web', a: 'Lab. 1' }, { d: 1, h: '13:00', f: '16:00', c: 'Base de datos II', a: 'Lab. 1' },
      { d: 2, h: '13:00', f: '16:00', c: 'Ingeniería de software', a: 'Aula 205' }, { d: 3, h: '13:00', f: '16:00', c: 'Desarrollo de aplicaciones web', a: 'Lab. 1' },
      { d: 4, h: '13:00', f: '15:00', c: 'Empleabilidad II', a: 'Aula 205' }
    ]
  };

  const CRONOGRAMA = [
    ['Inicio de matrícula', 'Se habilita la prematrícula en el portal y en caja'],
    ['Cierre de matrícula regular', 'Después se cobra matrícula extemporánea'],
    ['Inicio de clases', 'Primera sesión de todas las secciones'],
    ['Evaluaciones parciales', 'Semanas 8 y 9'],
    ['Evaluaciones finales', 'Semanas 16 y 17'],
    ['Cierre de actas', 'Docentes registran notas finales']
  ];

  /* Matrícula: Preinscrito → Matriculado (cuando paga y presenta documentos) */
  const MATRICULAS = [
    { id: 1, alumno: 'Valeria Huamán Cruz', dni: '74125896', producto: 'DSI', promocion: 'DSI-2027I-LCE-I', seccion: 'A', tipo: 'Nuevo', descuento: 'Beca excelencia 20%', pago: 'Pagado', docs: 'Completos', estado: 'Preinscrito' },
    { id: 2, alumno: 'Diego Ramírez Ponce', dni: '70458123', producto: 'DSI', promocion: 'DSI-2027I-LCE-I', seccion: 'B', tipo: 'Nuevo', descuento: '—', pago: 'Pendiente', docs: 'Completos', estado: 'Preinscrito' },
    { id: 3, alumno: 'Camila Gutiérrez Salas', dni: '72014589', producto: 'DSI', promocion: 'DSI-2026II-IND-IV', seccion: 'A', tipo: 'Secuencial', descuento: 'Convenio empresa 15%', pago: 'Pagado', docs: 'Completos', estado: 'Matriculado' },
    { id: 4, alumno: 'Renato Salazar Vera', dni: '45871236', producto: 'CON', promocion: 'CON-2027I-LCE-I', seccion: '—', tipo: 'Nuevo', descuento: '—', pago: 'Pendiente', docs: 'Faltan 2', estado: 'Preinscrito' },
    { id: 5, alumno: 'Lucía Mendoza Rojas', dni: '71236548', producto: 'ADM', promocion: 'ADM-2026II-SJL-II', seccion: 'A', tipo: 'Secuencial', descuento: 'Descuento S/ 50', pago: 'Pagado', docs: 'Completos', estado: 'Matriculado' },
    { id: 6, alumno: 'Mateo Quispe Flores', dni: '75896321', producto: 'MKT', promocion: 'MKT-2026II-ATE-III', seccion: 'B', tipo: 'Secuencial', descuento: '—', pago: 'Pagado', docs: 'Faltan 1', estado: 'Preinscrito' },
    { id: 7, alumno: 'Fiorella Castro Díaz', dni: '73214569', producto: 'XLS', promocion: 'XLS-2027I-VIR-I', seccion: 'C', tipo: 'Nuevo', descuento: 'Referido 10%', pago: 'Pagado', docs: 'Completos', estado: 'Matriculado' },
    { id: 8, alumno: 'Sebastián Torres León', dni: '48963214', producto: 'DSI', promocion: 'DSI-2026II-LCE-III', seccion: 'B', tipo: 'Secuencial', descuento: '—', pago: 'Pendiente', docs: 'Completos', estado: 'Retirado' }
  ];
  const TRAMITES_ACAD = [
    { id: 'TA-0412', alumno: 'Mateo Quispe Flores', tipo: 'Cambio de sección', detalle: 'MKT III · B → A (turno mañana)', fecha: '30/11/2026', estado: 'En revisión' },
    { id: 'TA-0411', alumno: 'Lucía Mendoza Rojas', tipo: 'Traslado de sede', detalle: 'San Juan de Lurigancho → Lima Centro', fecha: '29/11/2026', estado: 'Aprobado' },
    { id: 'TA-0409', alumno: 'Sebastián Torres León', tipo: 'Retiro', detalle: 'Retiro del ciclo 2026-II por motivos laborales', fecha: '27/11/2026', estado: 'Aprobado' },
    { id: 'TA-0406', alumno: 'Andrés Palacios Vega', tipo: 'Reingreso', detalle: 'DSI · reingreso al ciclo III en 2027-I', fecha: '26/11/2026', estado: 'En revisión' },
    { id: 'TA-0403', alumno: 'Rocío Medina Ortiz', tipo: 'Cambio de matrícula', detalle: 'ADM → CON (convalidan 4 cursos)', fecha: '24/11/2026', estado: 'Observado' }
  ];

  /* Descuentos: por condiciones, por monto, individual y referidos */
  const DESCUENTOS = [
    { codigo: 'DSC-001', nombre: 'Beca excelencia', tipo: 'Por condiciones', valor: '20 %', poblacion: '2027-I › Carreras › Todas', condiciones: 'Alumno nuevo · promedio ≥ 16', alcance: 64, vigencia: '01/02 – 20/03/2027', estado: 'Activo' },
    { codigo: 'DSC-002', nombre: 'Matrícula temprana', tipo: 'Por condiciones', valor: '10 %', poblacion: '2027-I › Carreras › Lima Centro', condiciones: 'Alumno nuevo · matricula antes del 15/02', alcance: 212, vigencia: '01/02 – 15/02/2027', estado: 'Activo' },
    { codigo: 'DSC-003', nombre: 'Convenio empresa', tipo: 'Por condiciones', valor: '15 %', poblacion: '2026-II › Todas › Todas las sedes', condiciones: 'Pertenece a empresa con convenio', alcance: 138, vigencia: '18/08 – 13/12/2026', estado: 'Activo' },
    { codigo: 'DSC-004', nombre: 'Descuento solidario', tipo: 'Por monto', valor: 'S/ 50 por cuota', poblacion: '2026-II › Carreras › Independencia', condiciones: 'Vive lejos de la sede', alcance: 87, vigencia: '18/08 – 13/12/2026', estado: 'Activo' },
    { codigo: 'DSC-005', nombre: 'Referido', tipo: 'Referidos', valor: '10 %', poblacion: '2027-I › Todas › Todas las sedes', condiciones: 'Referido por alumno matriculado', alcance: 41, vigencia: '01/02 – 20/03/2027', estado: 'Activo' },
    { codigo: 'DSC-006', nombre: 'Beca hermanos', tipo: 'Individual', valor: '100 %', poblacion: 'Asignación individual (3 alumnos)', condiciones: 'Autorizado por dirección', alcance: 3, vigencia: '2026-II', estado: 'Activo' },
    { codigo: 'DSC-007', nombre: 'Campaña verano 2026', tipo: 'Por condiciones', valor: '12 %', poblacion: '2026-I › Carreras › Todas', condiciones: 'Alumno nuevo', alcance: 310, vigencia: '02/02 – 20/03/2026', estado: 'Vencido' }
  ];

  window.ZegelAdmin = { PERIODO_ACTUAL, DIVISIONES, PRODUCTOS, PERIODOS, SEDES, MALLA_DSI, CERTIFICACIONES, PROMOCIONES, SECCIONES, HORARIO, CRONOGRAMA, MATRICULAS, TRAMITES_ACAD, DESCUENTOS, TURNOS };
})();
