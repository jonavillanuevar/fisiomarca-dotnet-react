# FisioMarca — Frontend v2

Segunda propuesta visual de la web de FisioMarca, **independiente de `frontend/` (v1)**. Toma como referencia el diseño del video de TikTok compartido: azul marino profundo, azul eléctrico, blanco/gris claro, tipografía geométrica, botones píldora, tarjetas redondeadas y secciones tipo landing.

La v1 no se modifica y sigue corriendo en el puerto `5173`.

## Ejecutar en local

```powershell
cd frontend-v2
npm install
npm run dev
```

- URL: http://localhost:5174
- Las llamadas `/api` se reenvían a la API local .NET en `http://localhost:5080` (ver `vite.config.ts`).
- Usa la misma API, base de datos y sesión que la v1.

## Scripts

- `npm run dev` — servidor de desarrollo en el puerto 5174.
- `npm run build` — verificación de tipos + build de producción.
- `npm run lint` — oxlint.
- `npm run preview` — sirve el build.

## Estructura

```
frontend-v2/
├── public/images/...        # Imágenes copiadas de la v1 (sin modificar la v1)
├── src/
│   ├── index.css            # Tailwind v4 + tokens v2 (navy, electric, mist) + componentes
│   ├── main.tsx             # Manrope Variable
│   ├── components/
│   │   ├── auth/            # AuthCard, TextField, FormAlert, AuthLoading, RequireAuth
│   │   ├── catalog/         # ServiceCard, ServiceCardSkeleton
│   │   ├── layout/          # Navbar flotante, Footer, Layout, Logo, ScrollToTop
│   │   └── ui/              # Reveal, SocialIcons
│   ├── context/             # AuthProvider (copiado de la v1)
│   ├── lib/                 # api, authApi, constants, format, useApi, auth
│   └── pages/               # Home, Servicios, Nosotros, auth, Mi cuenta, Admin, 404
├── index.html
└── vite.config.ts           # puerto 5174 + proxy /api
```

## Rutas

- `/` — Home landing: hero con foto, presentación, servicios, especialidades en bento oscuro, proceso + banda azul, contacto con formulario WhatsApp y mapa.
- `/servicios` — catálogo con búsqueda, precio máximo y categorías en píldoras.
- `/nosotros` — presentación, valores/visión/misión y sedes.
- `/login`, `/registro`, `/recuperar-password`, `/restablecer-password` — cuentas.
- `/mi-cuenta` — perfil y cambio de contraseña (requiere sesión).
- `/admin` — panel mínimo (requiere rol `Admin`).
- `*` — 404.

## Identidad v2

- **Colores**: navy `#061A4A`, navy profundo `#030F2B`, azul eléctrico `#1F5BFF`, mist `#F2F4F8`, tinta `#0A1428`.
- **Tipografía**: Manrope Variable.
- **Componentes**: botones `.v2-btn` (píldora), inputs `.v2-input`, chips `.v2-chip`, banda azul con patrón `.v2-blue-pattern`.
- **Navbar**: transparente sobre el hero; al hacer scroll se convierte en píldora navy con blur.
- **Efectos de scroll**: las tarjetas entran con inclinación 3D + elevación (`Reveal`), se escalonan, las imágenes tienen parallax (`ParallaxImage`), los números cuentan al entrar (`CountUp`) y las tarjetas tienen un brillo que sigue al cursor. Las animaciones se repiten cada vez que la tarjeta vuelve a entrar al viewport y se desactivan con `prefers-reduced-motion`.
- **Formulario de contacto**: no tiene backend propio; valida nombre y teléfono y abre WhatsApp con el mensaje precargado.

## Estado

Primera iteración de la v2: Home + páginas internas y flujos de cuenta adaptados al nuevo estilo. La reserva online (Slice 3) y el pago quedan pendientes, igual que en la v1.
