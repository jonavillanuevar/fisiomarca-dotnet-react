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

- **Dashboard** (`/admin`, solo rol `Admin`): hero navy con saludo y accesos a la web pública/cierre de sesión; debajo una barra blanca con el rango activo y los botones de rango `Hoy · Semana · Mes · Personalizado` (con inputs de fecha y validación) más un botón de actualizar.
- **KPIs**: tarjeta navy destacada de **Ingresos (S/)**, tarjeta de **Citas totales**, tarjeta de **Tasa de cancelación** con barra de progreso y tres tarjetas por estado (Programadas azul, Atendidas verde, Canceladas rojo) con porcentaje y barra.
- **Navegación del panel**: componente `AdminNav` con píldoras `Dashboard · Reservas · Servicios`; la sección activa usa fondo navy.
- **Gráficas**: “Reservas por día” con **Recharts** (barras apiladas por estado: Programadas azul, Atendidas verde, Canceladas rojo; tooltip con la fecha completa) y “Top servicios” con ranking, barra de proporción, citas atendidas e ingresos.
- **Calendario mensual**: cuadrícula de lunes a domingo con navegación de mes, día de hoy resaltado en azul eléctrico, puntos de color por estado y total de citas por día; leyenda inferior.
- **Próximas 24 horas**: lista de citas `Programada` con cliente, servicio, fecha/hora en Lima, precio y botón `Avisar por WhatsApp` (`wa.me`) solo si el cliente tiene teléfono; estado vacío ilustrado cuando no hay citas próximas.
- **Estados de carga/error**: carga inicial con spinner, actualizaciones suaves conservando los datos previos, alertas con reintento y estados vacíos para gráficas, top y próximas citas.
- **Servicios** (`/admin/servicios`): grid de tarjetas con imagen, estado Activo/Inactivo, categoría, precio y acciones `Editar` / `Desactivar·Activar`; formulario modal con nombre, precio, categoría, descripción, imagen y casilla de activo.
- **Reservas** (`/admin/reservas`): barra de filtros (rango, estado, servicio, búsqueda con retardo), botones `Exportar PDF` y `Exportar Excel`, tabla en escritorio y tarjetas en móvil. Acciones por cita: `Reprogramar` (modal con `SlotPicker` y disponibilidad real), `Marcar atendida`, `Cancelar` con confirmación inline y `Avisar por WhatsApp` si hay teléfono; estados vacíos y alertas de éxito/error.
