# Guía de diseño — FisioMarca

El frontend React toma como modelo el **proyecto original FisioMarca (ASP.NET Core MVC + Bootstrap)**: su estructura visual, tipografías, componentes y paleta se portaron a la SPA para mantener la misma apariencia. Los estilos viven en `frontend/src/styles/fm.css`; Tailwind CSS v4 se usa para layout y utilidades puntuales (`frontend/src/index.css`).

## 1. Principios

- **Fidelidad al proyecto original**: se conservan las mismas secciones, tarjetas, botones, radios, sombras y colores del MVC original.
- **Cercano y profesional**: fondo gris muy claro, superficies blancas, tarjetas redondeadas (16–26 px), sombras suaves y acentos azul/verde.
- **Jerarquía clara**: títulos Poppins ExtraBold (700–900), cuerpo Poppins 400–600 y la palabra "MarCa" en Pacifico como firma de marca.
- **Movimiento sutil**: transiciones de hover (elevación de tarjetas, zoom de imágenes) y carruseles controlados por botones; se respeta `prefers-reduced-motion`.
- **Accesible**: foco visible azul, etiquetas asociadas, `aria-label` en controles y contraste cuidado.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `--fm-bg` | `#F4F7F7` | Fondo general de la aplicación. |
| `--fm-text` | `#1F2937` | Texto principal. |
| `--fm-muted` | `#64748B` | Textos secundarios y ayudas. |
| `--fm-primary` | `#0D6EFD` | Azul de marca: enlaces, foco, chips activos, acentos. |
| `--fm-primary-dark` | `#0B5ED7` | Hover del azul primario. |
| `--fm-accent` | `#198754` | Verde del CTA principal del hero. |
| `--fm-white` | `#FFFFFF` | Tarjetas y superficies. |

Degradados usados por el diseño original:

- **Botón principal del hero** (`.btn-main`): `linear-gradient(135deg, #16a570, #118a60)`; hover `#138a60 → #0f7652`.
- **Botones azules** (`.btn-primary`, `.btn-fm-primary`, `.fm-category-btn`, `.svc-cat-link.active`): `linear-gradient(135deg, #2f66e8, #1f57de)`; hover `#285bd2 → #1a4dca`.
- **Hero de portada**: `linear-gradient(100deg, rgba(8,33,64,.30), rgba(9,73,131,.22) 35%, rgba(8,157,118,.24) 100%)` sobre la fotografía `/images/home/baner.webp`.
- **Hero de Nosotros**: `linear-gradient(120deg, rgba(14,101,255,.78), rgba(0,160,110,.72))` sobre `/images/nosotros/docnos.webp`.
- **Footer**: gradientes radiales azul/verde sobre `#0b1220 → #070c16`.
- **Secciones suaves**: `#eaf4ff` (historias, categorías) y `#f3f7ff` (cabeceras de panel).

## 3. Tipografía

- **Interfaz**: **Poppins** (400, 500, 600, 700, 800, 900), autoalojada con `@fontsource/poppins/latin-*.css`.
- **Marca**: **Pacifico** (400) para la palabra `MarCa` del wordmark (`@fontsource/pacifico/latin-400.css`).
- Escala base (equivalente Bootstrap): `h1` 2.5 rem, `h2` 2 rem, `h3` 1.75 rem, `h4` 1.5 rem; cuerpo 1 rem / 1.5.
- Títulos de sección: Poppins 800–900. Hero: `clamp(2rem, 4.5vw, 3.4rem)` con `line-height: 1.1`.
- El logo combina imagen (`/images/logos/fisio.png`) + `Fisio` (Poppins 800, `#0F172A`) + `MarCa` (Pacifico, `#0D6EFD`).

## 4. Radios, sombras y espaciado

- Contenedor: `.fm-container`, equivalente al `.container` de Bootstrap (máximo 1320 px desde 1400 px, con padding lateral de 12 px).
- `main`: padding superior 28 px e inferior 72 px.
- Radios: tarjetas 16–22 px; hero 26 px; botones 12–14 px; inputs 10 px; chips/píldoras 999 px; avatares circulares.
- Sombras suaves: tarjetas `0 10px 24px rgba(15,23,42,.06)`; hero `0 14px 40px rgba(0,0,0,.12)`; botones azules `0 8px 20px rgba(47,102,232,.28)`.
- Hover de tarjetas: `translateY(-3px/-4px)` y sombra más profunda.
- No se usan sombras duras ni bordes rectos de la identidad descartada.

## 5. Componentes y estructura

### Navbar (`components/layout/Navbar.tsx`)

- Fondo blanco, borde inferior tenue, sombra suave, `position: sticky` arriba.
- Izquierda: logo + wordmark. Derecha (escritorio): enlaces `Inicio`, `Nosotros`, `Servicios` en ese orden, con estado activo en píldora azul claro (`rgba(13,110,253,.08)`).
- Invitado: enlace `Iniciar sesión` (con icono). Con sesión: `Mi Panel` (cliente, píldora) o `Dashboard` (admin), saludo `Hola, {nombre completo}` y botón de logout con icono.
- Móvil (≤ 991.98 px): botón hamburguesa; panel blanco desplegable con los mismos enlaces y acciones.

### Footer (`components/layout/Footer.tsx`)

- Tres columnas (se apilan en móvil): marca + descripción + botones de contacto; "Síguenos" con botones circulares de redes y enlaces pequeños; tarjeta de ubicación con mapa embebido de Google Maps y enlace "Ver en Google Maps →".
- Fondo oscuro con gradientes azul/verde, línea inferior y copyright centrado.

### Home (`pages/HomePage.tsx`)

1. **Hero**: `.hero-home` con imagen de fondo, overlay degradado, badge translúcido "Centro de fisioterapia integral", titular "Recupera tu movimiento, vuelve a sentirte bien" alineado a la derecha y botón verde "Reservar cita" (lleva al login si no hay sesión; a servicios si ya inició sesión).
2. **Historias de recuperación y bienestar**: sección `#eaf4ff` redondeada; 3 tarjetas blancas por página con avatar circular centrado, nombre y testimonio; controles circulares azules a los lados que rotan entre las dos páginas de 3 historias. En móvil las tarjetas se apilan.
3. **Categorías**: sección `#eaf4ff` con título, botón outline "Ver todos" y grilla de 5 tarjetas oscuras (`#142033`): imagen superior (160 px), nombre, descripción y botón azul "Ver más" a ancho completo. Responsive: 5 → 3 → 1 columnas.

### Servicios (`pages/ServicesPage.tsx` + `components/catalog/ServiceCard.tsx`)

- Barra de filtros blanca redondeada: búsqueda (`Buscar servicio`), precio máximo con slider (`Precio máx: S/ 300`), botones "Aplicar" (azul) y "Limpiar" (outline).
- Layout de dos columnas: sidebar de categorías (tarjeta blanca, título `CATEGORÍAS`, enlace activo con degradado azul) y grilla de tarjetas (`auto-fill`, mínimo 260 px).
- Tarjeta de servicio: imagen de 200 px con padding interior y chip de categoría en píldora blanca; nombre, descripción de 3 líneas, precio `S/ 60.00` y botón azul "Reservar sesión" (enlace WhatsApp en esta porción).
- Estados: esqueletos con pulso, mensaje "No se encontraron servicios con esos filtros." y contador de resultados.

### Nosotros (`pages/AboutPage.tsx`)

- Hero con imagen y overlay azul/verde, título "Nosotros" y texto centrado.
- "¿Quiénes somos?" en dos columnas (texto + imagen redondeada) y tres tarjetas de valores/visión/misión con iconos (`valores.webp`, `vision.webp`, `mision.webp`) y sombra suave.
- "Nuestras sedes": panel azul claro con seis sedes en píldoras delineadas y carrusel de fotos de sede con controles e indicadores.

### Cuentas y seguridad

- **Login / Registro / Recuperación / Restablecer**: tarjeta blanca centrada (`.auth-card`) sobre el fondo gris, título azul oscuro, etiquetas e inputs Bootstrap-like (`.form-label`, `.form-control`), botones `btn-fm-primary` y `btn-fm-outline`.
- **Mi cuenta**: cabecera blanca con "Hola, {nombre}!" y pestañas (`Mi Perfil` activa, `Reservar sesión`); tarjeta de datos personales con avatar circular de inicial y tarjeta de cambio de contraseña.
- **Panel admin**: cabecera "Hola, {nombre}!" con `Dashboard`, "Ver la web pública" y "Cerrar sesión"; lista numerada de módulos futuros y tarjeta de sesión con estado del endpoint de salud.
- **403**: tarjeta centrada con icono, explicación y botones para volver.
- **404**: tarjeta centrada con "404" azul gigante y botones de regreso.

## 6. Imágenes y marca

- Logo: `frontend/public/images/logos/fisio.png` (optimizado desde el proyecto original) y `fisio-64.png` para favicon.
- Banner: `home/baner.webp`; historias: `stories/historia1..6.webp`; servicios: `services/*.webp`; nosotros: `nosotros/doc.webp`, `docnos.webp`, iconos MVV en WebP; sedes: `sedes/recepcion.webp`, `espera.webp`, `camilla.webp`.
- Las fotos de recepción y sala de espera muestran el logotipo FisioMarca original, coherente con la marca restaurada.

## 7. Movimiento y responsive

- Breakpoints equivalentes a Bootstrap: `sm` 576 px, `md` 768 px, `lg` 992 px, `xl` 1200 px, `xxl` 1400 px.
- Carrusel de historias: 3 columnas en `lg`, 2 en `md`, 1 en móvil; controles circulares laterales.
- Categorías: 5 columnas en escritorio, 3 en ≤1199 px, 1 en ≤575 px.
- Servicios: sidebar + grilla en escritorio; una columna en ≤991 px.
- `prefers-reduced-motion` desactiva animaciones y transiciones.

## 8. Mapa de archivos del frontend

```
frontend/
├── public/images/{home,logos,nosotros,sedes,services,stories}/
└── src/
    ├── index.css               # Tailwind + tokens base
    ├── styles/fm.css           # Identidad portada del proyecto original
    ├── main.tsx                # Poppins + Pacifico y montaje
    ├── components/
    │   ├── auth/               # AuthCard, TextField, FormAlert, AuthLoading, RequireAuth
    │   ├── catalog/            # ServiceCard, ServiceCardSkeleton
    │   ├── layout/             # Layout, Navbar, Footer, Logo, ScrollToTop
    │   └── ui/SocialIcons.tsx
    ├── lib/                    # api, useApi, constants, format, auth, authApi
    ├── pages/                  # Home, Servicios, Nosotros, 404, cuentas y panel
    └── types/
```
