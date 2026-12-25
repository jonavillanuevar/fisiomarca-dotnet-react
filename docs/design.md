# Guía de diseño — FisioMarca

Esta guía resume el lenguaje visual de la SPA. Los tokens están en `frontend/src/index.css` (Tailwind CSS v4, bloque `@theme`) y se usan directamente como utilidades (`bg-night`, `text-ink`, `text-aqua`…).

## 1. Principios

- **Editorial y con impacto**: titulares grandes, contraste fuerte entre bandas oscuras (`night`) y superficies claras (`mist`), y una serif expresiva (`Instrument Serif`) como acento puntual.
- **Color plano, sin degradados**: no se usa `linear-gradient`, `radial-gradient`, `bg-clip-text` ni halos difuminados en ningún elemento (fondos, botones, textos, iconos, superposiciones o controles). La profundidad se consigue con bloques de color sólido, geometría nítida (círculos, anillos, bloques girados, retículas) y sombras duras.
- **Cercano y profesional**: transmite salud y confianza sin parecer una plantilla genérica.
- **Consistente en las porciones**: el panel de administración (porción 4) reutilizará los mismos tokens, tipografía y componentes base.
- **Movimiento sutil**: las animaciones acompañan la lectura; nunca bloquean ni distraen. Se respeta `prefers-reduced-motion`.
- **Accesible por defecto**: contraste, foco visible, semántica y navegación con teclado.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `night` | `#04101A` | Fondo de portadas oscuras, bandas destacadas, pie de página, chips y placas sólidas sobre imagen. |
| `ink` | `#071826` | Texto principal, fondo oscuro secundario, slab de flecha y sombra dura sobre fondos claros. |
| `primary` | `#0B6E8F` | Marca, tarjetas destacadas sólidas, iconos y acento de titulares (serif en cursiva) sobre claro. |
| `ocean` | `#0C7E96` | Foco sobre fondos claros, texto de etiquetas, chips activos y relleno del deslizador. |
| `teal` | `#19B3A6` | Acento fresco: iconos, líneas, hilo superior del pie y hover de controles océano. |
| `aqua` | `#5EEAD4` | Acento luminoso sobre oscuro: palabra de titulares, etiquetas, slab del botón de vidrio y foco. Nunca se usa como sombra dura de otro acento. |
| `coral` | `#FF7A59` | Acento cálido: acción principal plana, líneas de eyebrow, comillas decorativas y hover de iconos sociales. |
| `mist` | `#F3F8FA` | Fondo general de la aplicación y tarjetas suaves. |
| `white` | `#FFFFFF` | Tarjetas y superficies elevadas. |

Reglas de uso:

- **Sin degradados**: cualquier superficie o texto usa un color sólido (con opacidad si hace falta). Las texturas decorativas son SVG nítidos (`bg-grid-dark`, `bg-grid-light`, `bg-dots-light`), nunca fades ni máscaras.
- El texto principal es `ink`; el texto secundario usa `ink/60`–`ink/75` en fondos claros y `white/60`–`white/75` en oscuros.
- Sobre `night`, los acentos usan `aqua`; el coral se reserva para la acción principal y detalles decorativos.
- El coral no se usa como color de texto sobre blanco para textos largos (sí como etiqueta sobre `ink`, con contraste ~7:1).
- Los estados de error usan `coral` con fondos muy suaves (`bg-coral/5`, `border-coral/20`) y el icono en bloque coral sólido con sombra dura.
- Los bloques de color sobre fondos oscuros usan opacidades bajas (p. ej. `bg-aqua/[0.07]`, `border-coral/20`, `bg-primary/45`); sobre fondos claros, `bg-teal/35` o `bg-primary/15`.

## 3. Tipografía

- **Interfaz**: **Plus Jakarta Sans Variable**, autoalojada con `@fontsource-variable/plus-jakarta-sans` (token `--font-sans`).
- **Acento editorial**: **Instrument Serif** (400 y 400 itálica, subconjunto latino, `@fontsource/instrument-serif/latin-400*.css`; ~42 KB), token `--font-display`. Se usa en cursiva y sin negrita para una palabra del titular, números de pasos, números de galería y comillas grandes.
- Títulos: `font-extrabold tracking-[-0.035em]`/`tracking-[-0.04em]`. La palabra de acento se escribe así: `<em className="font-display font-normal italic text-primary">…</em>` en fondos claros y `text-aqua` en fondos oscuros (nunca con degradado ni `bg-clip-text`).

Escala usada en la web pública:

| Elemento | Clases orientativas |
|---|---|
| H1 portada | `text-[2.65rem] sm:text-6xl lg:text-7xl xl:text-[5.2rem] leading-[0.98] tracking-[-0.04em]` |
| H1 páginas internas | `text-[2.5rem] sm:text-5xl lg:text-6xl xl:text-7xl leading-none tracking-[-0.04em]` |
| Palabra de acento del H1 | `block font-display text-[1.1em] font-normal italic leading-[0.95] text-aqua` |
| H2 de sección | `text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.04] tracking-[-0.035em]` |
| Título de tarjeta | `text-lg sm:text-xl font-extrabold tracking-[-0.02em]` |
| Cuerpo | `text-base sm:text-lg leading-relaxed` |
| Texto secundario | `text-sm sm:text-[15px] leading-relaxed text-ink/60` |
| Etiqueta de sección (eyebrow) | `text-[11px] font-bold uppercase tracking-[0.24em] text-ocean` (o `text-aqua` sobre oscuro) precedida de una línea sólida coral `h-[2px] w-7 bg-coral` |

## 4. Espaciado, radios y sombras

- Contenedor: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Secciones: `py-20 lg:py-28` en la web pública; separación entre bloques `gap-4`/`gap-6`.
- Radios: **botones `rounded-2xl` equivalentes (1,15 rem; `sm` 0,95 rem; `lg` 1,35 rem), nunca píldoras**; chips e inputs `rounded-xl`/`rounded-2xl`; tarjetas `rounded-[1.75rem]`/`rounded-[2rem]`; imágenes destacadas y bandas `rounded-[2.25rem]`/`rounded-[2.5rem]`. Los únicos elementos `rounded-full` son badges decorativos no interactivos, avatares, los puntos de la retícula y la pista del deslizador.
- **Sombras duras** (sin blur, `box-shadow: Xpx Ypx 0 0 color`): botones, placas de precio, chips activos, tiles de icono y algunas tarjetas flotantes. En fondos claros la sombra es `#071826`; en secciones `bg-night` (o `[data-surface="dark"]`) la sombra es tonal para no mezclar dos acentos: coral profundo (`#c2472d`) en el botón primario, teal profundo (`#075a6c`) en el océano y azul oscuro sólido (`#0c2537`) en el botón de vidrio.
- **Sombras suaves de elevación** (con blur, sin tinte de degradado) solo en tarjetas y contenedores grandes, p. ej. `shadow-[0_18px_40px_-30px_rgba(7,24,38,0.4)]`. Hover de tarjetas: `-translate-y-1.5` y sombra más profunda.
- **Decoración geométrica plana**: círculos sólidos a baja opacidad, anillos con `border-[Npx]`, bloques girados (`rotate-12`), retículas SVG `bg-grid-dark`/`bg-grid-light` y puntos `bg-dots-light`. Nada de `blur-2xl`/`blur-3xl`, `animate-aurora` ni máscaras de desvanecido.
- Bordes: `border border-ink/[0.06]` sobre superficies claras; `border-white/10` sobre oscuras.
- **Vidrio contenido**: solo la barra de navegación al hacer scroll (`bg-night/85 backdrop-blur-xl`), el botón `.btn-glass` (`backdrop-blur`) y los badges pequeños sobre fondos oscuros. Los chips flotantes sobre imágenes y el menú móvil usan color sólido (`bg-night`) para garantizar legibilidad.

## 5. Componentes

### Botones: bloque + flecha

Los estilos viven en `index.css` (`@layer components`) y el chip de icono en `components/ui/Button.tsx` (`ButtonIcon`). **Nunca son píldoras ni usan degradados, brillos ni resplandores**: cada botón es un bloque de color plano con un **slab cuadrado de flecha incrustado a la derecha**, borde fino y sombra dura.

Anatomía y movimiento:

- Contenedor `.btn`: `border-radius` 1,15 rem, padding mínimo (`0.3rem 0.3rem 0.3rem 1.35rem`), `font-weight: 800`, etiqueta + `.btn-icon` (slab de `2.3rem`, radio `0.8rem`).
- Reposo: sombra dura `4px 4px 0 0`.
- Hover: el botón se eleva `-2px, -2px`, la sombra crece a `6px 6px 0 0` y la flecha se desliza 3 px hacia la dirección de la acción.
- Activo (`:active`): la sombra colapsa a `0 0` y el botón baja `4px, 4px` (sensación de pulsación física).
- Tamaños: `.btn-sm` (radio 0,95 rem, slab 1,75 rem, sombra 3→5 px, activo 3 px) y `.btn-lg` (radio 1,35 rem, slab 2,7 rem, sombra 5→7 px, activo 5 px). `.btn-icon-left` coloca el slab a la izquierda y desliza la flecha hacia atrás.
- Sin `background-image`, sin pseudo-elementos de brillo y sin `filter`. Solo se animan `transform`, `box-shadow`, `background-color`, `color` y `border-color`.

| Clase | Reposo | Hover | Uso |
|---|---|---|---|
| `.btn .btn-primary` | Cuerpo coral `#FF7A59`, texto y borde `ink`, slab `ink` con flecha coral, sombra dura `ink`. En oscuro: borde `white/18` y sombra coral profundo `#c2472d`. | Cuerpo `ink`, texto coral, slab coral con flecha `ink`; en claro la sombra pasa a coral. En oscuro el cuerpo pasa a blanco con texto `ink`, borde blanco, slab coral con flecha `ink` y sombra `#c2472d`. | Acción principal: "Reservar cita", "Reservar", "Limpiar filtros" (vacío), CTA de WhatsApp en bandas oscuras. |
| `.btn .btn-ocean` | Cuerpo océano `#0C7E96`, texto blanco, slab `ink` con flecha `aqua`, sombra `ink`. En oscuro: borde `white/18` y sombra teal profundo `#075a6c`. | Cuerpo `ink`, texto `aqua`, slab `aqua` con flecha `ink`, sombra `teal` (en oscuro `#075a6c`). | Acción afirmativa secundaria: "Reintentar". |
| `.btn .btn-glass` | Fondo `white/6`, borde `white/18`, texto blanco, slab `aqua` con flecha `ink`, sombra sólida `#0c2537`, `backdrop-blur`. | Fondo blanco, texto `ink`, slab `ink` con flecha `aqua`. | Acción secundaria sobre fondos oscuros (WhatsApp en hero, "Ver en Google Maps", menú móvil). |
| `.btn .btn-outline` | Fondo blanco, borde `ink/14`, texto `ink`, slab `ink` con flecha `aqua`, sombra `#c7d9e1`. | Cuerpo `ink`, texto blanco, slab coral con flecha `ink`, sombra coral. | Acción neutra sobre fondos claros ("Limpiar filtros" en la tarjeta de filtros). |

Contraste: coral + `ink` ≈ 7:1; océano + blanco ≈ 4,7:1; blanco + `ink` > 14:1; `aqua` + `ink` > 10:1.

Las secciones oscuras se detectan con `:is([class*="bg-night"], [data-surface="dark"])`; la cabecera fija lleva `data-surface="dark"` para que su CTA use la sombra coral profundo y el hover blanco también cuando es transparente sobre el hero. Para ancho completo en móvil se añade `w-full sm:w-auto`. Los objetivos táctiles se mantienen ≥ 40 px.

### Layout

- **Navbar** (`components/layout/Navbar.tsx`): fija, transparente sobre la portada oscura; al hacer scroll (> 24 px) o con el menú abierto toma `bg-night/85 backdrop-blur-xl` con borde `white/10`. Enlace activo con subrayado sólido `bg-aqua` y barra de progreso de lectura (`useScroll` + `useSpring`) sólida `bg-aqua`. CTA "Reservar cita" (`.btn-primary .btn-sm`). En móvil, botón `rounded-xl` con `aria-expanded`/`aria-controls`, panel desplegable **sólido** `bg-night` con enlaces numerados, CTA y datos de contacto; cierre con Escape o al pulsar un enlace.
- **Logo** (`components/layout/Logo.tsx`): icono `Activity` en cuadrado `bg-primary` con sombra dura `3px 3px 0 0 #5eead4` y rotación leve en hover + wordmark "FisioMarca" (en oscuro, "Marca" en `text-aqua` sólido). Variante `inverted` para navbar y pie.
- **Footer**: fondo `night` con hilo superior sólido `h-[3px] bg-teal`, anillo decorativo plano (`border-primary/25`) tras la marca de agua, cuatro columnas (marca y redes, contacto, navegación, ubicación) y una marca de agua tipográfica gigante "FisioMarca" en `text-white/[0.06]` sólido. Redes: hover plano `bg-coral text-night`.
- **Layout**: enlace "Saltar al contenido", navbar, `main` con `id="contenido"` y footer; `overflow-x-clip` para contener la geometría decorativa.

### Web pública

- **Portada** (`HomePage`): hero oscuro con retícula SVG, círculo `aqua` tenue, anillo `primary` y bloque girado coral; badge con punto pulsante, titular con palabra serif `text-aqua`, dos CTA (`.btn-primary` + `.btn-glass`), fila de estadísticas (45 min, especialidades y tratamientos desde la API) y composición de imagen con bloque de offset sólido `bg-primary/80`, placa de caption `bg-night`, dos chips flotantes sólidos `bg-night` y sello circular giratorio (SVG `textPath`, fondo sólido). Debajo, grilla bento de beneficios superpuesta al hero (tarjeta destacada `bg-primary` con anillo plano + dos tarjetas blancas con tiles de icono `bg-coral`/`bg-teal` y línea superior sólida), cinta de especialidades en bucle (`animate-marquee`, se pausa en hover), servicios destacados, banda oscura de categorías en grilla bento (primera categoría 2×2; cada tarjeta combina ventana de imagen + panel sólido `bg-[#081926]` con índice, título, descripción y flecha coral), pasos con tiles `bg-primary`, sombra dura y números serif delineados, carrusel de testimonios con scroll-snap y controles (siguiente en `bg-primary` con sombra dura), y `CtaBand`.
- **Sección con encabezado** (`SectionHeading`): eyebrow con línea sólida coral + título (`ReactNode`, admite la palabra en serif) + descripción y acción opcional a la derecha; variantes centrada y `dark`.
- **Reveal** (`Reveal`): entrada al hacer scroll (opacidad 0→1 y 24 px, 0,65 s, `once`). Con `prefers-reduced-motion` se desactiva el desplazamiento y la duración.
- **Tarjeta de servicio** (`ServiceCard`): imagen 4:3 con zoom; chip de categoría sólido `bg-night/90` con borde `white/15`; precio en placa blanca sólida `rounded-xl` con sombra dura `3px 3px 0 0`; duración "Sesión de 45 minutos", título, descripción de hasta 3 líneas y botón `.btn-primary .btn-sm` a ancho completo con enlace `wa.me`.
- **Página de servicios** (`ServicesPage`): hero oscuro compacto con geometría plana, tarjeta de filtros blanca superpuesta (`-mt-20`) con buscador `rounded-2xl` (se oculta la "x" nativa del navegador), deslizador de precio con **pista plana**: una barra de fondo `bg-ink/10` con relleno sólido `bg-ocean` hasta el valor y el `<input type="range">` (`.range`) superpuesto con pista transparente y thumb blanco con borde océano, chips de categoría `rounded-xl` con `aria-pressed` y estado activo sólido `bg-ocean` + sombra dura, y botón "Limpiar filtros". Los filtros viven en la URL (`q`, `categoria`, `precio`), con debounce de 350 ms. Debajo: contador `aria-live`, grilla de tarjetas y banda oscura de ayuda con CTA de WhatsApp (`.btn-primary`).
- **Estados**: esqueletos (`ServiceCardSkeleton` y bloques `animate-pulse`) durante la carga, `ErrorState` con tile coral y botón `.btn-ocean`, y estado vacío con tile `bg-primary` y sombra dura, título grande y acción `.btn-primary` para limpiar filtros.
- **Nosotros** (`AboutPage`): hero oscuro con geometría plana y datos de la clínica; "Quiénes somos" con imagen enmarcada sobre bloque offset `bg-teal/35` y tarjeta flotante blanca con sombra dura; pilares en grilla asimétrica (Valores destacada en `bg-primary` con anillo plano); enfoque con imagen sobre bloque offset `bg-teal/40`, chip sólido `bg-night` y lista numerada con tiles `bg-primary`; instalaciones en mosaico (primera imagen 2×2) con placas de caption sólidas `bg-night`; tarjeta oscura de ubicación con geometría plana y CTA `.btn-primary` a Google Maps.
- **404** (`NotFoundPage`): sección oscura a pantalla completa con "404" serif gigante de fondo (`text-white/[0.045]`), geometría plana, tile `bg-aqua` con sombra dura, badge, titular con palabra `text-aqua` y dos CTA (`.btn-primary` con icono a la izquierda y `.btn-glass`).
- **Banda CTA** (`CtaBand`): panel oscuro redondeado con retícula SVG, círculo `aqua` tenue, anillo coral y bloque `primary` girado; badge, titular con palabra serif `text-aqua`, descripción y botones "Reservar cita" (`.btn-primary .btn-lg`) y "Escríbenos por WhatsApp" (`.btn-glass .btn-lg`).

### Panel de administración (porción 4)

Reutilizará los mismos tokens y patrones: encabezados con `SectionHeading`, tarjetas blancas `rounded-[1.75rem] border-ink/[0.06]`, botones `.btn` (`.btn-primary` para acciones principales, `.btn-ocean`/`.btn-outline` para secundarias), inputs `rounded-2xl`, sombras duras para controles y tablas con estados vacíos claros. Los gráficos usarán la paleta `primary`, `ocean`, `teal`, `coral` e `ink/20` en colores sólidos.

## 6. Movimiento

- Librería: `motion` (`motion/react`) para revelados, flotación de chips y barra de progreso; CSS para la cinta de especialidades, el sello giratorio, el punto pulsante del badge y las transiciones de botones.
- Solo se animan opacidad, `transform`, `box-shadow` y colores; nunca propiedades de layout costosas ni degradados.
- Duraciones: 200–350 ms en menús y hover; 650 ms en revelados; retardos escalonados de 40–80 ms entre tarjetas; flotación de chips de 5,5–6,5 s; sello giratorio de 26 s; cinta de 38 s.
- Los botones tienen su propia curva `cubic-bezier(0.22, 1, 0.36, 1)` y una transición rápida (80 ms) al pulsar.
- `useReducedMotion` en componentes React y regla CSS global para `prefers-reduced-motion: reduce` (desactiva animaciones, transiciones y la cinta).
- El desplazamiento al cambiar de ruta es instantáneo (`ScrollToTop`), sin animación.

## 7. Responsive

- Breakpoints estándar de Tailwind (`sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px).
- Móvil primero (diseño base a 390 px): una columna, CTA a ancho completo, menú hamburguesa, grillas bento apiladas.
- `sm`: dos columnas de tarjetas; `md`: tres columnas en pasos y pilares, enlaces de escritorio visibles; `lg`: grillas de 12 columnas en portada y "Nosotros", bento de categorías 4 columnas con primera tarjeta 2×2.
- Las imágenes destacadas usan `aspect-[4/5]` en el hero y `aspect-[4/3]` en tarjetas y galería móvil.
- Objetivo mínimo de área táctil: 40–44 px en botones e iconos.

## 8. Accesibilidad

- Un solo `h1` por página; jerarquía de `h2`/`h3` sin saltos.
- Enlaces e iconos con texto o `aria-label`; iconos decorativos con `aria-hidden="true"`.
- Imágenes informativas con `alt` descriptivo; las decorativas con `alt=""`.
- Foco visible en dos tonos: `outline-ocean` sobre fondos claros y `outline-aqua` dentro de secciones `bg-night` o `[data-surface="dark"]` (regla `:is(...) :focus-visible`).
- `aria-expanded`/`aria-controls` en el menú móvil, `aria-pressed` en chips de categoría, `aria-live="polite"` en el contador de resultados, `role="alert"` en errores.
- Campos con `<label>` asociado (`htmlFor`/`id`); el deslizador incluye `aria-valuetext` en soles y su pista visual está marcada `aria-hidden="true"`.
- Texto sobre imagen siempre en placa sólida (`bg-night`) o con contraste verificado; el coral no se usa como texto sobre blanco.
- Enlace "Saltar al contenido" como primer elemento enfocable.

## 9. Imágenes

- Origen: imágenes del monolito original, optimizadas a **WebP** (calidad 76–80, ancho máximo 1600 px en el hero y 800 px en servicios).
- Peso total actual: ~650 KB para 26 imágenes (antes ~5,5 MB).
- Rutas públicas: `frontend/public/images/{home,services,stories,nosotros}/…`.
- Carga diferida (`loading="lazy" decoding="async"`) salvo la imagen principal de la portada (`fetchPriority="high"`).
- Las imágenes de servicios se referencian desde la API con ruta relativa (`/images/services/…`), por lo que el frontend y la API comparten el mismo origen.
- Las superposiciones sobre imagen son placas o barras sólidas (`bg-night`, `bg-night/90`, `bg-white`), nunca degradados.

## 10. Contenido y tono

- Idioma: español de Perú; moneda `S/` (formateada como `S/ 80`, sin decimales si son cero).
- Tono: cercano, claro y profesional; se evitan promesas médicas absolutas y cifras inventadas.
- Textos institucionales e historias provienen del monolito original; los datos de contacto son los de la clínica (Los Olivos, Lima; WhatsApp `+51 923 153 028`).
- Horario visible: lunes a viernes, 7:00 a.m. – 7:00 p.m.; sesiones de 45 minutos.
- El número de especialidades, tratamientos y servicios mostrados proviene de la API.

## 11. Mapa de archivos del frontend

```
frontend/
├── public/
│   ├── favicon.svg
│   └── images/{home,services,stories,nosotros}/
└── src/
    ├── App.tsx                 # Rutas de React Router
    ├── index.css               # Tailwind + tokens + botones + utilidades + keyframes
    ├── main.tsx                # Fuentes (Plus Jakarta Sans + Instrument Serif), estilos y montaje
    ├── components/
    │   ├── catalog/            # ServiceCard, ServiceCardSkeleton
    │   ├── layout/             # Layout, Navbar, Footer, Logo, ScrollToTop
    │   └── ui/                 # Button (ButtonIcon), Reveal, SectionHeading, ErrorState, CtaBand, SocialIcons
    ├── lib/                    # api, useApi, constants, format
    ├── pages/                  # HomePage, ServicesPage, AboutPage, NotFoundPage
    └── types/                  # Tipos del catálogo (espejo de los DTOs)
```
