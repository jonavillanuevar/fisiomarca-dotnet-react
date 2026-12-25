# Guía de diseño — Temple (Ruta B)

Esta guía resume el lenguaje visual de la SPA. Los tokens están en `frontend/src/index.css` (Tailwind CSS v4, bloque `@theme`) y se usan como utilidades (`bg-ink`, `text-aqua`, `font-mono`…).

> **Contexto:** la marca visible de la web es **Temple · Fisioterapia y rehabilitación**. La piel Ruta B se aplicó sobre la estructura existente del sitio (mismas secciones, mismas tarjetas, mismo hero 7/5); los nombres técnicos de solución, ensamblados, base de datos y cookie de refresh conservan `FisioMarca` en esta etapa.

## 1. Principios

- **Suizo y editorial**: papel cálido, tinta casi negra y aqua como único acento. Retícula visible, reglas de 1–2 px, composición asimétrica y tipografía condensada con carácter.
- **Estructura estable**: la piel no cambia la arquitectura de las páginas. La Home mantiene hero oscuro 7/5, bento de beneficios superpuesto, cinta, servicios en tarjetas de 3 columnas, bento oscuro de categorías, tres pasos, carrusel de historias, banda CTA y footer.
- **Color plano, sin degradados**: prohibido `linear-gradient`, `radial-gradient`, `bg-clip-text` y halos difuminados. La profundidad se consigue con bloques de color sólido, geometría rectangular y sombras duras.
- **Recto y nítido**: radios de 2–3 px; sin píldoras, sin vidrio (`backdrop-blur`) y sin sombras difusas. Las únicas formas circulares permitidas son puntos de estado y el texto circular del sello decorativo.
- **Movimiento con propósito**: animaciones breves que acompañan la lectura; se respeta `prefers-reduced-motion`.
- **Accesible por defecto**: contraste, foco visible en dos tonos, semántica y navegación con teclado.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `paper` | `#F4F1EA` | Fondo general de la aplicación, fondos claros y texto sobre tinta. |
| `ink` / `night` | `#07131C` | Texto principal, portadas y bandas oscuras, botones, bordes y sombra dura. |
| `aqua` / `teal` / `coral` | `#5EEAD4` | Único acento: bloques de titulares, slabs de flechas, sombras duras, etiquetas sobre oscuro, foco en oscuro. Los tokens heredados `teal` y `coral` son alias de `aqua`; no existe coral en la interfaz. |
| `primary` / `ocean` | `#07131C` | Alias de tinta para utilidades heredadas (tiles, chips activos, foco, enlaces). |
| `mist` | `#F4F1EA` | Alias de papel. |
| `white` | `#FBF9F4` | Papel claro para tarjetas y superficies elevadas sobre `mist`. |
| rojo (`red-*`) | Tailwind | Solo estados de error de formularios. |

Reglas de uso:

- **Sin degradados** en fondos, botones, textos, iconos ni superposiciones. Las texturas son SVG nítidos (`bg-grid-dark`, `bg-grid-light`, `bg-dots-light`, que ahora dibuja retícula).
- Texto principal `ink`; secundario `ink/65`–`ink/75` sobre claro y `paper/60`–`paper/70` sobre oscuro.
- Sobre `ink`, los acentos y etiquetas usan `aqua`; los textos largos nunca usan aqua sobre papel (contraste insuficiente).
- Los titulares destacan una palabra o frase con un **bloque aqua y texto tinta** (`<em className="not-italic bg-aqua px-1.5 text-ink">…</em>`). En titulares oscuros se usa texto aqua (`<em className="not-italic text-aqua">…</em>`). En frases largas se parte en dos bloques `inline-block` para que el fondo no quede vacío al saltar de línea.
- La fotografía va en **blanco y negro** (`grayscale contrast-[1.05]`) y recupera color en hover en tarjetas y Galería.

## 3. Tipografía

- **Interfaz y display**: **Archivo Variable** (`@fontsource-variable/archivo/wdth.css`, ejes de peso 100–900 y ancho 62–125 %), token `--font-sans` y `--font-display`.
- **Microtexto**: **JetBrains Mono Variable** (`@fontsource-variable/jetbrains-mono`), token `--font-mono`, para etiquetas, índices, metadatos, horarios, chips y textos auxiliares.
- Se retiraron Plus Jakarta Sans e Instrument Serif. No se usa cursiva decorativa.
- Los titulares usan `font-display font-extrabold uppercase` con `leading-[0.9]`–`leading-[0.95]`, `tracking-[-0.04em]` y ancho condensado (`[font-stretch:82%]`–`[font-stretch:90%]`).
- El wordmark y la marca de agua del footer usan ancho expandido (`[font-stretch:118%]`).

Escala orientativa:

| Elemento | Clases |
|---|---|
| H1 portada | `font-display text-[2.9rem] sm:text-6xl lg:text-7xl xl:text-[5.6rem] font-extrabold uppercase leading-[0.86] [font-stretch:82%]` |
| H1 páginas internas | `font-display text-[2.7rem] sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold uppercase leading-[0.88] [font-stretch:82%]` |
| H2 de sección | `font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold uppercase leading-[0.95] [font-stretch:86%]` |
| Título de tarjeta | `font-display text-lg sm:text-xl font-extrabold uppercase leading-[1.05] [font-stretch:94%]` |
| Cuerpo | `text-[15px] sm:text-base leading-[1.7]` |
| Secundario | `text-sm leading-relaxed text-ink/65` o `text-paper/65` |
| Eyebrow | `font-mono text-[10px] font-semibold uppercase tracking-[0.14em]` con línea de 16 × 2 px (`bg-ink` en claro, `bg-aqua` en oscuro) |
| Metadatos / mono | `font-mono text-[9px]–[10px] font-medium uppercase tracking-[0.1em]` |

## 4. Espaciado, radios y sombras

- Contenedor: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Secciones: `py-20 lg:py-28`; separaciones `gap-4`/`gap-6`.
- **Radios**: 2 px para controles, chips, iconos y placas; 3 px para tarjetas, bandas y paneles. Los tokens `--radius-sm` a `--radius-4xl` están mapeados a 2–4 px. No se usan `rounded-full`, `rounded-2xl` ni radios arbitrarios grandes, salvo puntos de estado y el sello circular.
- **Sombras duras** (`box-shadow: Xpx Ypx 0 0 color`): botones (`aqua` en reposo, `ink`/`paper` en hover), tiles de icono (`ink` o `aqua`), placas de precio, tarjetas destacadas (`6px 6px 0 0 #5eead4`) y tarjetas superpuestas (filtros, auth, panel). No hay sombras con blur.
- **Bordes**: `border-ink/15`–`border-ink/20` sobre claro; `border-paper/15`–`border-paper/20` sobre oscuro.
- **Deco geométrica plana**: retícula SVG, cuadrados aqua a baja opacidad, marcos de 1 px y bloques sólidos pequeños. Sin círculos gigantes, anillos gruesos ni vidrio.

## 5. Componentes

### Botones: bloque + flecha

Los estilos viven en `index.css` (`@layer components`) y el slab de icono en `components/ui/Button.tsx` (`ButtonIcon`). Son bloques rectangulares (radio 2–3 px) con etiqueta en mayúsculas, slab de flecha incrustado y sombra dura.

| Clase | Reposo | Hover | Uso |
|---|---|---|---|
| `.btn .btn-primary` | Bloque `ink`, texto `paper`, borde `ink`, slab `aqua` con icono `ink`, sombra dura `aqua` 4 px. En oscuro: borde `paper/32` y sombra `aqua`. | Fondo `aqua`, texto `ink`, slab `ink` con icono `aqua`, sombra `ink`; en oscuro, sombra `paper`. | Acción principal: "Reservar cita", "Ingresar", "Enviar enlace", "Reintentar". |
| `.btn .btn-on-dark` | Bloque transparente, borde `paper/36`, texto `paper`, slab `aqua`, sombra dura `paper/22`. | Fondo `paper`, texto `ink`, slab `ink` con icono `aqua`, sombra `aqua`. | Acción secundaria sobre fondos oscuros: WhatsApp en hero/CTA, Google Maps, menú móvil. |
| `.btn .btn-outline` | Fondo `white`, borde `ink/28`, texto `ink`, slab `ink` con icono `aqua`, sombra `ink/20`. | Fondo `ink`, texto `paper`, slab `aqua` con icono `ink`, sombra `aqua`. | Acción neutra sobre claro: "Limpiar filtros", "Probar con otro correo", "Volver al inicio". |

Anatomía y movimiento: `.btn` (slab 2,15 rem, sombra 4 px), `.btn-sm` (slab 1,7 rem, 3→5 px), `.btn-lg` (slab 2,45 rem, 5→7 px). Hover: se eleva 2 px y crece la sombra; `:active`: la sombra colapsa y el botón baja. `.btn-icon-left` coloca el slab a la izquierda. Sin `backdrop-filter`, sin degradados y sin filtros.

Las secciones oscuras se detectan con `:is([class*="bg-night"], [data-surface="dark"])`. La cabecera fija lleva `data-surface="dark"`.

### Layout

- **Navbar** (`components/layout/Navbar.tsx`): fija, transparente sobre la portada oscura; al hacer scroll (> 24 px) o con el menú abierto toma `bg-ink` sólido con borde `paper/15`. Enlaces en JetBrains Mono con subrayado aqua activo y barra de progreso de lectura. CTA "Reservar cita". En móvil, botón `rounded-[2px]` con `aria-expanded`/`aria-controls`, panel desplegable **sólido** `bg-ink` con enlaces numerados en mono, CTA y datos de contacto; cierre con Escape o al pulsar un enlace.
- **Logo** (`components/layout/Logo.tsx`): bloque con la letra **T** (aqua sobre tinta en claro; tinta sobre aqua en oscuro), wordmark `TEMPLE` en Archivo expandida y descriptor `FISIOTERAPIA Y REHABILITACIÓN` en mono. Variante `inverted` para navbar y pie.
- **Footer**: fondo `ink` con hilo superior aqua de 2 px y retícula; cuatro columnas (marca y redes, contacto, navegación, ubicación) y marca de agua tipográfica gigante `TEMPLE` en `text-paper/[0.07]`. Redes: hover plano `bg-aqua text-ink`.
- **Layout**: enlace "Saltar al contenido" (bloque tinta con texto aqua), navbar, `main` con `id="contenido"` y footer; `overflow-x-clip`.

### Web pública

- **Portada** (`HomePage`): conserva la estructura de siempre con la piel Ruta B.
  - Hero oscuro 7/5 con retícula, badge plano con punto aqua, titular condensado y frase destacada en bloques aqua, dos CTA (`.btn-primary` + `.btn-on-dark`), métricas (45 min, especialidades y tratamientos desde la API) y composición de imagen: foto en blanco y negro, bloque offsets aqua, placa de caption `bg-ink`, dos chips informativos sólidos con sombra dura aqua y sello cuadrado giratorio.
  - Bento de beneficios superpuesto: tarjeta destacada `bg-ink` con borde y sombra aqua (watermark `45`) + dos tarjetas claras con borde `ink/15`, tiles aqua con sombra dura y línea superior aqua.
  - Cinta de especialidades: banda `ink` con nombres en Archivo condensada, cuadrados aqua y animación `animate-marquee` (se pausa en hover).
  - Servicios destacados: `SectionHeading` + grilla de tarjetas de 3 columnas.
  - Categorías: banda `ink` con bento 4 columnas (primera 2×2); imagen en blanco y negro que recupera color en hover + panel `bg-ink` con borde, índice en mono, título condensado y flecha aqua.
  - Pasos: tres columnas con borde superior, tiles tinta/aqua y números delineados en Archivo condensada.
  - Historias: carrusel con scroll-snap, tarjetas `bg-mist` con borde, comilla en bloque aqua, avatares cuadrados en blanco y negro y controles rectangulares.
  - `CtaBand` y footer.
- **Sección con encabezado** (`SectionHeading`): eyebrow mono con línea + título condensado + descripción y acción opcional; variantes centrada y `dark`.
- **Reveal** (`Reveal`): entrada al hacer scroll (opacidad 0→1 y 24 px, 0,65 s, `once`). Con `prefers-reduced-motion` se desactiva.
- **Tarjeta de servicio** (`ServiceCard`): imagen 4:3 en blanco y negro con zoom y color en hover; chip de categoría `bg-ink text-aqua` con borde; precio en placa `bg-paper` con sombra dura; duración en mono; título condensado; descripción de hasta 3 líneas; botón `.btn-primary .btn-sm` a ancho completo con enlace `wa.me`.
- **Página de servicios** (`ServicesPage`): hero oscuro compacto con titular y frase en bloque aqua; tarjeta de filtros `bg-white` con borde y sombra dura tinta superpuesta (`-mt-20`); buscador con input plano, deslizador de precio con pista de 8 px, relleno `ink` y thumb aqua cuadrado con sombra dura, chips de categoría rectangulares en mono y botón "Limpiar filtros". Filtros en la URL (`q`, `categoria`, `precio`), debounce de 350 ms. Debajo: contador `aria-live`, grilla de tarjetas y banda oscura de ayuda con CTA de WhatsApp.
- **Estados**: esqueletos (`ServiceCardSkeleton` y bloques `animate-pulse`), `ErrorState` con tile tinta/aqua y botón `.btn-primary`, y estado vacío con tile `bg-ink text-aqua`, título condensado y acción `.btn-primary`.
- **Nosotros** (`AboutPage`): hero oscuro; "Quiénes somos" con imagen en blanco y negro sobre bloque offset aqua y chip de ubicación con sombra dura; pilares en grilla asimétrica (Valores destacada en `bg-ink` con sombra aqua); enfoque con imagen offset, chip oscuro y lista numerada en mono con tiles tinta/aqua; Galería en mosaico (primera imagen 2×2) con placas de caption sólidas; tarjeta oscura de ubicación con CTA a Google Maps. Las fotos de recepción con el logotipo anterior se retiraron de la galería.
- **404** (`NotFoundPage`): sección oscura a pantalla completa con "404" gigante condensado de fondo, bloque aqua con icono, badge mono, titular con frase en bloque aqua y dos CTA (`.btn-primary` con icono a la izquierda y `.btn-on-dark`).
- **Banda CTA** (`CtaBand`): panel `bg-ink` con borde y retícula, cuadrados aqua, badge mono, titular en Archivo condensada con palabra aqua, descripción y botones "Reservar cita" (`.btn-primary .btn-lg`) y "Escríbenos por WhatsApp" (`.btn-on-dark .btn-lg`).

### Cuentas y seguridad (porción 2)

- **Estructura de páginas**: `AuthHero` (portada oscura con retícula, titular condensado y frase en bloque aqua) + `AuthCard` (tarjeta `bg-white` con borde `ink/20` y sombra dura `5px 5px 0 0 #07131C` que se superpone con `-mt-20`/`-mt-24`; `max-w-xl` para formularios y `max-w-5xl` para perfil/panel).
- **Formularios**: `TextField` con etiqueta en mono mayúsculas (`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60`), input `rounded-[2px] border border-ink/20 bg-mist/70 px-4 py-3` y foco `border-ink`. Los avisos usan `FormAlert` plano: error en rojo, éxito (`border-ink/20 bg-aqua/25 text-ink`) e info (`border-ink/20 bg-ink/[0.04]`).
- **Login** (`/login`): formulario email/contraseña y enlace a recuperación. No muestra cuentas demo. Los avisos de éxito llegan mediante flash en `sessionStorage`.
- **Registro** (`/registro`): nombre completo, email, teléfono opcional, contraseña y confirmación; validación local con la misma política que el backend y auto-login.
- **Recuperación** (`/recuperar-password`, `/restablecer-password`): solicitud con respuesta genérica y pantalla de confirmación; restablecimiento con token del enlace, aviso de sesiones cerradas y enlace a login.
- **Mi cuenta** (`/mi-cuenta`): grilla 7/5; datos personales a la izquierda; a la derecha tarjeta `bg-mist/60` para cambiar contraseña y tarjeta oscura `bg-ink` con el acceso a "Mis reservas" o al panel.
- **Panel mínimo** (`/admin`): grilla 7/5 con lista numerada de módulos futuros (índices en mono sobre tinta) y tarjeta oscura de sesión que verifica `GET /api/admin/health`.
- **Estados de sesión**: `AuthLoading` (banda oscura con spinner aqua), `RequireAuth` redirige a `/login` sin sesión y muestra una tarjeta de acceso restringido (403 amigable) si un cliente entra a `/admin`.
- **Navbar**: invitado → enlace "Ingresar" + CTA "Reservar cita"; con sesión → chip con el **nombre visible del usuario** + logout y CTA en pantallas anchas. En móvil el menú sólido muestra "Ingresar"/"Crear cuenta" o la tarjeta del usuario con su nombre, "Ir a mi cuenta"/"Ir al panel" y "Cerrar sesión".

### Panel de administración (porción 4)

Reutilizará los mismos tokens y patrones: encabezados con `SectionHeading`, tarjetas `bg-white` con borde `ink/15` y radio 3 px, botones `.btn` (`.btn-primary`, `.btn-on-dark`, `.btn-outline`), inputs `rounded-[2px]`, sombras duras para controles y tablas con estados vacíos claros. Los gráficos usarán `ink`, `aqua`, `ink/20` y el rojo solo para alertas.

## 6. Movimiento

- Librería: `motion` (`motion/react`) para revelados, flotación de chips y barra de progreso; CSS para la cinta, el sello giratorio, el punto pulsante del badge y las transiciones de botones.
- Solo se animan opacidad, `transform`, `box-shadow` y colores; nunca propiedades de layout costosas ni degradados.
- Duraciones: 180–300 ms en menús y hover; 650 ms en revelados; retardos escalonados de 40–80 ms entre tarjetas; flotación de chips de 5,5–6,5 s; sello giratorio de 26 s; cinta de 38 s.
- `useReducedMotion` en componentes React y regla CSS global para `prefers-reduced-motion: reduce`.

## 7. Responsive

- Breakpoints estándar de Tailwind (`sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px).
- Móvil primero (base 390 px): una columna, CTA a ancho completo, menú hamburguesa, bento apilado.
- `sm`: dos columnas de tarjetas; `md`: tres columnas en pasos y enlaces de escritorio; `lg`: grillas de 12 columnas, bento de categorías de 4 columnas con primera tarjeta 2×2.
- Las frases destacadas en aqua se parten en bloques `inline-block` para que el fondo no se extienda vacío al saltar de línea.
- Objetivo mínimo de área táctil: 40–44 px en botones e iconos.

## 8. Accesibilidad

- Un solo `h1` por página; jerarquía de `h2`/`h3` sin saltos.
- Enlaces e iconos con texto o `aria-label`; iconos decorativos con `aria-hidden="true"`.
- Imágenes informativas con `alt` descriptivo; decorativas con `alt=""`.
- Foco visible en dos tonos: tinta sobre fondos claros y aqua dentro de secciones `bg-night` o `[data-surface="dark"]`.
- `aria-expanded`/`aria-controls` en el menú móvil, `aria-pressed` en chips de categoría, `aria-live="polite"` en el contador de resultados, `role="alert"` en errores.
- Campos con `<label>` asociado (`htmlFor`/`id`); el deslizador incluye `aria-valuetext` en soles.
- Texto sobre imagen siempre en placa sólida `bg-ink`; el aqua no se usa como texto largo sobre papel.

## 9. Imágenes

- Origen: imágenes del monolito original, optimizadas a **WebP** (calidad 76–80, ancho máximo 1600 px en el hero y 800 px en servicios).
- Peso total actual: ~650 KB para 26 imágenes.
- Rutas públicas: `frontend/public/images/{home,services,stories,nosotros}/…`.
- Carga diferida (`loading="lazy" decoding="async"`) salvo la imagen principal de la portada (`fetchPriority="high"`).
- Tratamiento Ruta B: blanco y negro con `contrast-[1.05]`; color solo en hover de tarjetas y galería.
- Las fotos de recepción y sala de espera con el logotipo anterior (`recepcion.webp`, `espera.webp`) ya no se muestran en la galería; se reemplazaron por tomas de sesión, acompañamiento y técnicas manuales.

## 10. Contenido y tono

- Idioma: español de Perú; moneda `S/` (`S/ 80`, sin decimales si son cero).
- Tono: cercano, claro y profesional; sin promesas médicas absolutas ni cifras inventadas.
- Marca visible: **Temple · Fisioterapia y rehabilitación**, lema de apoyo “Calma y fuerza para volver a moverte”.
- Horario visible: lunes a viernes, 7:00 a.m. – 7:00 p.m.; sesiones de 45 minutos.
- El número de especialidades, tratamientos y servicios mostrados proviene de la API.

## 11. Mapa de archivos del frontend

```
frontend/
├── public/
│   ├── favicon.svg            # Bloque tinta con la T aqua (sin degradado)
│   └── images/{home,services,stories,nosotros}/
└── src/
    ├── App.tsx                 # Rutas de React Router
    ├── index.css               # Tailwind + tokens + botones + utilidades + keyframes
    ├── main.tsx                # Fuentes (Archivo + JetBrains Mono), estilos y montaje
    ├── components/
    │   ├── catalog/            # ServiceCard, ServiceCardSkeleton
    │   ├── layout/             # Layout, Navbar, Footer, Logo, ScrollToTop
    │   └── ui/                 # Button (ButtonIcon), Reveal, SectionHeading, ErrorState, CtaBand, SocialIcons
    ├── lib/                    # api, useApi, constants, format, auth, authApi
    ├── pages/                  # HomePage, ServicesPage, AboutPage, NotFoundPage, cuentas y panel
    └── types/                  # Tipos del catálogo y de autenticación
```
