# Guía de diseño — FisioMarca

El frontend React (v2, en `frontend/`) usa una identidad propia: azul marino profundo, azul eléctrico, superficies claras y tipografía Manrope. Tailwind CSS v4 y los tokens/componentes de `frontend/src/index.css` concentran los estilos. La v1 anterior (navbar blanca, Poppins/Pacifico) fue retirada.

## 1. Principios

- **Landing premium y clara**: secciones oscuras con foto y azul eléctrico alternadas con superficies claras; mucho aire y jerarquía marcada.
- **Cercano y profesional**: tarjetas y botones tipo píldora, radios generosos y sombras suaves azuladas.
- **Movimiento con intención**: tilt 3D, parallax, spotlight y contadores que se repiten al entrar al viewport; se respeta `prefers-reduced-motion`.
- **Accesible**: foco visible, etiquetas asociadas, `aria-label` en controles icono y contraste cuidado sobre fondos oscuros.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `navy` | `#061A4A` | Fondos oscuros, navbar sólida, tarjetas de resumen. |
| `navy-deep` | `#030F2B` | Footer y degradados profundos. |
| `electric` | `#1F5BFF` | CTA, enlaces, foco, chips activos y acentos. |
| `electric-soft` | `#7FA6FF` | Acento sobre fondos navy. |
| `mist` | `#F2F4F8` | Fondo general claro de páginas y tarjetas. |
| `ink` | `#0A1428` | Texto principal. |
| `muted` | `#5B6B88` | Textos secundarios y ayudas. |
| `line` | `#E3E8F2` | Bordes y divisores. |

- Gradiente de marca: de `navy` a `electric` en bandas y encabezados de confirmación.
- Banda azul con patrón: `.v2-blue-pattern` (iconos de fisioterapia en SVG).
- Sombras: azuladas y amplias en tarjetas (`0 30px 70px -40px rgba(3,15,43,.45)`) y botones (`0 14px 28px -14px rgba(31,91,255,.8)`).

## 3. Tipografía

- **Interfaz**: **Manrope Variable** (`@fontsource-variable/manrope`), autoalojada.
- Títulos: extra bold (800) con tracking negativo (`-0.03em` a `-0.045em`).
- Hero de página: `text-4xl` → `text-6xl` según breakpoint.
- Etiquetas: `.v2-eyebrow` / `.v2-label` en mayúsculas pequeñas con tracking amplio.

## 4. Componentes y estructura

- **Contenedor**: `.v2-container` (ancho máximo ~1320 px con padding lateral).
- **Botones**: `.v2-btn` píldora; variantes `.v2-btn-blue`, `.v2-btn-white`, `.v2-btn-outline-light`, `.v2-btn-outline-dark` y tamaño `.v2-btn-sm`.
- **Inputs**: `.v2-input` (fondo `mist`, radio 1.1rem, foco azul eléctrico).
- **Chips**: `.v2-chip` para categorías, precios y estados.
- **Navbar** (`components/layout/Navbar.tsx`): transparente sobre el hero; al hacer scroll se vuelve píldora navy con blur. Incluye carrito con contador, `Mis reservas` para clientes autenticados, acceso a `Mi Panel`/`Dashboard`, saludo y logout. En móvil: carrito compacto + menú desplegable navy.
- **Footer** (`components/layout/Footer.tsx`): fondo `navy-deep`; navegación adaptada a la sesión (público, mis reservas/mi panel o dashboard).
- **Reveal / ParallaxImage / CountUp**: animaciones de entrada con `once: false`, inclinación 3D, parallax y contadores; el formulario de contacto y las tarjetas usan spotlight que sigue al cursor.
- **Catálogo** (`components/catalog/ServiceCard.tsx`): tarjeta con imagen, categoría, precio y botón `Agregar`; sin cantidades, un servicio ya agregado muestra `En el carrito`.

## 5. Reservas (porción 3)

- **Carrito** (`/carrito`): lista de hasta 3 servicios únicos (máximo 135 min), duración total, total y CTA al checkout. Al llegar al límite, el catálogo deshabilita nuevos servicios y muestra un aviso. Persistido en `localStorage` (`fisiomarca.cart.v1`).
- **Checkout** (`/checkout`): resumen de la reserva, selector de fecha, franjas de 30 minutos agrupadas en mañana/tarde (`SlotPicker`), notas y confirmación. Requiere sesión; el login/registro devuelve al checkout.
- **Mis reservas** (`/mis-reservas`): próximas sesiones e historial; cada cita muestra fecha en Lima, hora, servicio, precio y estado. Cancelar pide confirmación; reprogramar abre el selector de fecha/franjas en línea.
- **Estados**: `Programada` (azul), `Atendida` (verde) y `Cancelada` (rojo). Las acciones de cliente solo aparecen cuando la API marca `canCancel`/`canReschedule`.
- **Zona horaria**: la API envía UTC; la SPA lo muestra en `America/Lima` con utilidades de `lib/appointments.ts`.

## 6. Panel de administración

- **Layout de administración** (`AdminLayout`, rutas `/admin/*`): no usa la navbar ni el footer públicos. Sidebar fijo navy (`#061A4A → #030F2B`) con logo, tarjeta de usuario (avatar con inicial, nombre y rol), navegación agrupada (`Principal: Dashboard · Reservas · Servicios`, `Gestión: Clientes · Reportes`, `Sistema: Configuración`) con el ítem activo en azul eléctrico, **toggle de tema claro/oscuro** persistente (`localStorage`), “Ver web pública” y “Cerrar sesión”. En móvil hay topbar navy con hamburguesa y drawer animado con overlay; se cierra con Escape. Las páginas entran con una transición suave (`motion`).
- **Tema oscuro:** variables/overrides CSS bajo `html[data-admin-theme='dark'] .admin-root` (superficies `#111A2B`, fondo `#0B1220`, bordes `#22304A`, texto claro); las gráficas Chart.js y FullCalendar adaptan sus colores al tema.
- **Cabeceras de sección**: cada página del panel abre con un eyebrow azul, título grande en tinta, subtítulo en `muted` y acciones a la derecha (p. ej. “Gestionar servicios” y “Exportar PDF” en Dashboard, “Nuevo servicio” en Servicios).
- **Dashboard** (`/admin`): barra blanca con el rango activo y los botones `Hoy · Semana · Mes · Personalizado` (con inputs de fecha y validación) más un botón de actualizar.
- **KPIs**: tarjeta navy destacada de **Ingresos (S/)**, tarjeta de **Citas totales**, tarjeta de **Tasa de cancelación** con barra de progreso y tres tarjetas por estado (Programadas azul, Atendidas verde, Canceladas rojo) con porcentaje y barra.
- **Gráficas**: **Chart.js** mediante `react-chartjs-2`. “Reservas por día” en barras apiladas por estado (Programadas azul, Atendidas verde, Canceladas rojo) con tooltip oscuro navy y fecha completa; “Top servicios” en barras horizontales con tooltip de citas, atendidas e ingresos. Sin animación para evitar parpadeos al redimensionar.
- **Calendario (FullCalendar)**: vistas Mes/Semana/Día, eventos como bloques de color por estado con hora y servicio, tooltip nativo con cliente, modal de detalle al hacer clic (cliente, teléfono, fecha, estado, precio, notas, WhatsApp y “Ver reservas del día”) y clic en un día para abrir sus reservas. Al navegar de mes se consultan los eventos del mes visible.
- **Próximas 24 horas**: lista de citas `Programada` con cliente, servicio, fecha/hora en Lima, precio y botón `Avisar por WhatsApp` (`wa.me`) solo si el cliente tiene teléfono; estado vacío ilustrado cuando no hay citas próximas.
- **Estados de carga/error**: carga inicial con spinner, actualizaciones suaves conservando los datos previos, alertas con reintento y estados vacíos para gráficas, top y próximas citas.
- **Servicios** (`/admin/servicios`): tabla en escritorio con miniatura, nombre/descripción, categoría, precio, estado Activo/Inactivo y acciones `Editar` / `Desactivar·Activar`; en móvil se muestran tarjetas con la misma información. Formulario modal con nombre, precio, categoría, descripción, imagen y casilla de activo.
- **Reservas** (`/admin/reservas`): barra de filtros (rango, estado, servicio, búsqueda con retardo), botones `Exportar PDF` y `Exportar Excel`, tabla en escritorio y tarjetas en móvil. Acciones por cita: `Reprogramar` (modal con `SlotPicker` y disponibilidad real), `Marcar atendida`, `Cancelar` con confirmación inline y `Avisar por WhatsApp` si hay teléfono; estados vacíos y alertas de éxito/error.
- **Paginación** (`components/admin/Pagination.tsx`): componente reutilizable con “Mostrando X–Y de Z”, botones anterior/siguiente y números de página con elipsis; `aria-current="page"` y `aria-label` en controles. Reservas y Clientes paginan en el backend (10 por página, máximo 50, página fuera de rango ajustada a la última); Servicios pagina en el cliente (9 por página). Cambiar filtros o búsqueda vuelve a la página 1. Las exportaciones ignoran la página y descargan todas las citas filtradas.

## 7. Accesibilidad

- **Contraste:** textos, botones y etiquetas cumplen WCAG AA (4.5:1) en la web pública y en el panel, tanto en tema claro como oscuro. Se reforzaron los botones de acción del panel (Reprogramar, WhatsApp, Programada) y los textos secundarios del footer.
- **Calendario y gráficas:** FullCalendar se limpia de atributos ARIA inválidos/vacíos que genera la librería y los canvas de Chart.js llevan `aria-label` descriptivo; las celdas de día conservan su texto visible.
- **Teclado y foco:** controles nativos o con `aria-label`, cierre de modales/drawer con `Escape`, foco visible en botones/inputs y estados `aria-pressed`, `aria-expanded`, `aria-modal` y `aria-current` (NavLink) donde corresponde.
- **Semántica:** listas `ul/ol` con `li` directos, jerarquía de encabezados por página, formularios con `label` asociado, errores con `role="alert"` y mensajes de éxito con `role="status"`.
- **Movimiento:** `prefers-reduced-motion` desactiva animaciones y transiciones; los contadores muestran el valor final.
- **Auditoría:** revisión con `axe-core` (WCAG 2.0/2.1 A y AA) sobre Home, Servicios, Nosotros, Login, Registro, Recuperar contraseña y todas las rutas del panel en tema claro y oscuro, sin violaciones detectadas.

## 8. Carga diferida, entrega y pruebas E2E

- **Rutas diferidas** (`src/App.tsx`): `HomePage` se importa de forma directa (bundle inicial); el resto de páginas públicas, `AdminLayout` y todas las páginas `/admin/*` usan `React.lazy` + `Suspense`. El panel (Chart.js, FullCalendar) y sus estilos quedan en chunks aparte que el navegador solo descarga al entrar. El chunk principal pasó de ~1 056 kB a ~453 kB (146,8 kB gzip).
- **Indicador de carga** (`components/ui/PageLoading.tsx`): spinner con `role="status"` y texto “Cargando…”; tiene variante clara para el panel. `Layout` y `AdminLayout` suspenden el `<Outlet />` para que la navegación entre rutas diferidas muestre el indicador sin desmontar navbar/sidebar.
- **Contraste y movimiento**: los estilos del panel se cargan con su propio chunk; los overrides de tema oscuro (`html[data-admin-theme='dark']`) y `prefers-reduced-motion` siguen aplicando en todas las rutas.
- **Entrega**: `frontend/nginx.conf` añade CSP, cabeceras de seguridad, gzip, caché inmutable para `/assets/*` con hash y revalidación de `index.html`; conserva `X-Forwarded-Proto` para que la cookie de refresh sea `Secure` detrás de un proxy TLS.
- **Playwright** (`frontend/e2e/`): 8 tests contra la pila Docker real. Proyecto `chromium` (escritorio 1440 × 900: pública, reserva y panel) y `mobile-chromium` (390 × 844: menú público, drawer del panel, tarjetas y paginación). Comprueban visibilidad real, ausencia de scroll horizontal, persistencia del tema oscuro, descargas PDF/Excel, paginación real y que un cliente no accede a `/admin`. La CSP se revisó con Playwright sin errores de consola en web pública ni panel.
