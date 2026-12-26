# FisioMarca — Frontend

SPA React 19 + Vite + TypeScript + Tailwind CSS v4 de FisioMarca. Es el único frontend del proyecto (la v1 anterior fue retirada).

Identidad visual tomada del video de referencia: azul marino profundo, azul eléctrico, blanco/gris claro, tipografía geométrica Manrope, botones píldora, tarjetas redondeadas y secciones tipo landing.

## Ejecutar en local

```powershell
cd frontend
npm install
npm run dev
```

- URL: http://localhost:5173
- Las llamadas `/api` se reenvían a la API local .NET en `http://localhost:5080` (ver `vite.config.ts`).

## Scripts

- `npm run dev` — servidor de desarrollo en el puerto 5173.
- `npm run build` — verificación de tipos + build de producción.
- `npm run lint` — oxlint.
- `npm run preview` — sirve el build.

## Estructura

```
frontend/
├── public/images/...        # Imágenes optimizadas (WebP/PNG)
├── src/
│   ├── index.css            # Tailwind v4 + tokens (navy, electric, mist) + componentes
│   ├── main.tsx             # Manrope Variable
│   ├── components/
│   │   ├── admin/           # AdminLayout (sidebar/tema/drawer) y Pagination
│   │   ├── auth/            # AuthCard, TextField, FormAlert, AuthLoading, RequireAuth
│   │   ├── booking/         # SlotPicker (franjas mañana/tarde)
│   │   ├── catalog/         # ServiceCard, ServiceCardSkeleton
│   │   ├── layout/          # Navbar flotante, Footer, Layout, Logo, ScrollToTop
│   │   └── ui/              # Reveal, ParallaxImage, CountUp, SocialIcons
│   ├── context/             # AuthProvider, CartProvider
│   ├── lib/                 # api, authApi, appointmentsApi, appointments, constants, format, useApi, spotlight
│   └── pages/               # Home, Servicios, Nosotros, Carrito, Checkout, Mis reservas, auth, Mi cuenta, Admin, 404
├── index.html
└── vite.config.ts           # puerto 5173 + proxy /api
```

## Rutas

- `/` — Home landing: hero con foto, presentación, servicios, especialidades en bento oscuro, proceso + banda azul, contacto con formulario WhatsApp y mapa.
- `/servicios` — catálogo con búsqueda, precio máximo (S/ 50–100) y categorías en píldoras. Los servicios se agregan al carrito (sin cantidades y máximo 3 por cita).
- `/nosotros` — presentación, valores/visión/misión y sedes.
- `/carrito` — servicios seleccionados (hasta 3) y total; continuar al checkout.
- `/checkout` — fecha, horario disponible, notas y confirmación de la reserva de 1 a 3 servicios (45 min cada uno, requiere sesión).
- `/mis-reservas` — citas del cliente con cancelar/reprogramar según reglas (requiere sesión).
- `/login`, `/registro`, `/recuperar-password`, `/restablecer-password` — cuentas.
- `/mi-cuenta` — perfil y cambio de contraseña (la tarjeta de contraseña se abre desde el botón “¿Olvidaste tu contraseña?”; requiere sesión).
- `/admin`, `/admin/reservas`, `/admin/servicios`, `/admin/clientes`, `/admin/reportes`, `/admin/configuracion` — panel de administración con **layout propio** (sidebar navy agrupado, tema claro/oscuro persistente, sin navbar/footer públicos; drawer en móvil y transiciones entre páginas). Dashboard con rango Hoy/Semana/Mes/Personalizado, Ingresos (S/), KPIs animados, gráficas **Chart.js** clicables, **FullCalendar** con modal de detalle y próximas 24 horas; reservas con filtros (también por URL), acciones y exportación PDF/Excel; servicios en tabla/tarjetas; clientes con métricas; reportes con vista previa y configuración de perfil/contraseña (requiere rol `Admin`).
- `*` — 404.

## Identidad y efectos

- **Colores**: navy `#061A4A`, navy profundo `#030F2B`, azul eléctrico `#1F5BFF`, mist `#F2F4F8`, tinta `#0A1428`.
- **Tipografía**: Manrope Variable.
- **Componentes**: botones `.v2-btn` (píldora), inputs `.v2-input`, chips `.v2-chip`, banda azul con patrón `.v2-blue-pattern`.
- **Navbar**: transparente sobre el hero; al hacer scroll se convierte en píldora navy con blur, con contador del carrito.
- **Efectos de scroll**: tarjetas con inclinación 3D + elevación (`Reveal`) que se repiten cada vez que entran al viewport, aparición escalonada, parallax en imágenes (`ParallaxImage`), contadores (`CountUp`) y spotlight que sigue al cursor. Respeta `prefers-reduced-motion`.
- **Formulario de contacto**: valida nombre y teléfono y abre WhatsApp con el mensaje precargado (no tiene backend propio).
- **Reservas**: carrito sin cantidades (máximo 3 servicios por cita, 45 min cada uno) → checkout con disponibilidad real → Mis reservas (cancelar/reprogramar). El pago queda para una etapa posterior.
- **Panel admin**: layout propio con sidebar (`AdminLayout`), gráficas con **Chart.js** (`react-chartjs-2`); las descargas de reportes PDF/Excel se piden con el token en memoria y se guardan con un enlace temporal del navegador.
