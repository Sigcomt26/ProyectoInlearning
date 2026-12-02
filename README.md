# Propuesta de diseño InLearning (prototipo HTML/CSS/JS)

Abrir `index.html` en el navegador. No requiere servidor ni dependencias (las fuentes cargan desde Google Fonts; sin internet usa Segoe UI).

## Flujo
1. `index.html` — Login InLearning (cualquier usuario + contraseña de 4+ caracteres).
2. `malla.html` — Malla con los 4 institutos (IDAT, Zegel IPAE, Corriente Alterna, ITS) + acceso al Dashboard de dirección.
   - Menú del usuario: administrador → Dashboard, Configuración, Cerrar sesión; usuario normal → Ver perfil, Restablecer contraseña, Cerrar sesión.
   - `dashboard.html` — Dashboard de dirección consolidado (matrícula, morosidad, asistencia, riesgo, deserción) con filtros y vista de tabla.
3. `configuracion/seguridad.html` — Configuración general: solo **Seguridad** (Usuarios, Roles, Accesos por aplicativo, Políticas, Auditoría). Intranet visible como opcional.
4. `zegel/` — Instituto de ejemplo con tema Zegel (#FE004E):
   - `inicio.html` Resumen: aviso de matrícula, "Tu próximo paso", alerta de riesgo, Mi horario semanal, Pendientes, Mi avance de carrera (anillos + camino a titularte) y "Personalizar inicio"
   - `actividad.html` Línea de tiempo Importante / Próximo / Reciente (inspirado en Blackboard)
   - `cursos.html` Mis cursos (filtros, tabs, riesgo, favoritos) + panel Tareas pendientes
   - `curso.html?cod=…` Detalle del curso: contenido, entregas, notas con calculadora "¿Qué nota necesito?" y anuncios
   - `pagos.html` Pagos (pendientes/pagados, flujo de pago simulado)
   - `tramites.html` Mis solicitudes con seguimiento por etapas + catálogo de trámites
   - `configuracion.html` Mantenedores propios del aplicativo (Carreras, Periodos, Sedes)

## Estructura
- `assets/css/tokens.css` — Paleta EVA, tipografía y temas por instituto (`data-theme`).
- `assets/css/styles.css` — Base, componentes, shell (esqueleto SigOne), login, malla y pantallas.
- `assets/js/shell.js` — Sidebar + header estilo SigOne (`apps-layout`), menús por aplicativo.
- `assets/js/ui.js` — Modal, toast, tabla CRUD (equivalente a `config-table`).
- `assets/js/pages/*.js` — Lógica de cada pantalla (datos de ejemplo en memoria).

## Para replicar otro instituto
Copiar la carpeta `zegel/`, cambiar `data-theme` (idat | corriente | its) y agregar su entrada en `APPS` de `shell.js`.

## Referencias de benchmark
Trilce y Blackboard (ver documentos del Project: benchmark-trilce.md y benchmark-blackboard.md).

## Pendientes
- Logo oficial de InLearning (se usa un wordmark provisional) y SVG de ITS.
- Comparar con las capturas del sistema actual (reunión con soporte).

## Dos usuarios de demostración (Zegel IPAE)
- **Administrador** (`aarcela`): ve la malla con los 4 institutos y Dirección. En Zegel entra al panel de gestión académica inspirado en Smart: Dashboard del instituto, Programación (promociones, secciones, horarios), Matrícula (prematrícula → matrícula, trámites académicos), Descuentos (reglas y simulador) y Configuración (productos y divisiones, currículos con prerrequisitos, periodos y sedes). El ícono de gráficos de la barra superior abre el dashboard general de dirección.
- **Estudiante** (`cgutierrez`): ve solo Zegel y entra al campus virtual (inicio, cursos, actividad, pagos y trámites).
- En el login hay botones de cuentas de demostración que rellenan el formulario.
