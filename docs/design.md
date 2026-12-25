# Guía de diseño — FisioMarca

Esta guía resume el lenguaje visual de la SPA. Los tokens están en `frontend/src/index.css` (Tailwind CSS v4, bloque `@theme`) y se usan directamente como utilidades (`bg-night`, `text-ink`, `text-aqua`…).

## 1. Principios

- **Editorial y con impacto**: titulares grandes, contraste fuerte entre bandas oscuras (`night`) y superficies claras (`mist`), y una serif expresiva (`Instrument Serif`) como acento puntual.
- **Degradados como acento quirúrgico**: se reservan para las acciones principales, los iconos destacados, las auroras de fondo y una palabra del titular. El resto es color sólido.
- **Cercano y profesional**: transmite salud y confianza sin parecer una plantilla genérica.
- **Consistente en las porciones**: el panel de administración (porción 4) reutilizará los mismos tokens, tipografía y componentes base.
- **Movimiento sutil**: las animaciones acompañan la lectura; nunca bloquean ni distraen. Se respeta `prefers-reduced-motion`.
- **Accesible por defecto**: contraste, foco visible, semántica y navegación con teclado.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `night` | `#04101A` | Fondo de portadas oscuras, bandas destacadas, pie de página y botón de vidrio. |
| `ink` | `#071826` | Texto principal y fondos oscuros secundarios. |
| `primary` | `#0B6E8F` | Marca, acento de titulares (serif en cursiva), iconos y estados activos. |
| `primary-dark` | `#08556F` | Reserva para hover de controles sólidos. |
| `ocean` | `#0C7E96` | Extremo claro del degradado océano, foco sobre fondos claros y texto de etiquetas. |
| `teal` | `#19B3A6` | Acento fresco: iconos, líneas decorativas, deslizador. |
| `aqua` | `#5EEAD4` | Acento luminoso sobre oscuro: etiquetas, iconos, foco y destellos. |
| `coral` | `#FF7A59` | Acento cálido: acción principal (degradado coral → ámbar) y comillas decorativas. |
| `ember` | `#FFB36B` | Extremo claro del degradado de la acción principal. |
| `mist` | `#F3F8FA` | Fondo general de la aplicación y tarjetas suaves. |
| `white` | `#FFFFFF` | Tarjetas y superficies elevadas. |

Degradados del sistema (definidos en `index.css`):

- **Océano** (`#093F63 → #0B6E8F → #0C7E96`): superficies destacadas, iconos, chips activos y botón `.btn-ocean`. Texto blanco (contraste ≥ 4,5:1).
- **Coral → ámbar** (`#FF6B4A → #FF8E55 → #FFBE6B`): acción principal `.btn-ember`. Texto `ink`/`#06141F` para mantener el contraste.
- **Texto acento** (`text-accent-light`: aqua → celeste → melocotón): solo sobre fondos oscuros, en palabras en cursiva de los titulares.
- **Auroras**: halos radiales difuminados (`blur-2xl`) que se mueven muy despacio (`animate-aurora`).

Reglas de uso:

- El texto principal es `ink`; el texto secundario usa `ink/60`–`ink/75` en fondos claros y `white/60`–`white/75` en oscuros.
- Sobre `night`, los acentos usan `aqua`; el coral se reserva para la acción principal y detalles decorativos.
- El coral no se usa como color de texto sobre blanco para textos largos.
- Los estados de error usan `coral` con fondos muy suaves (`bg-coral/5`, `border-coral/20`) y el icono en degradado coral → ámbar.

## 3. Tipografía

- **Interfaz**: **Plus Jakarta Sans Variable**, autoalojada con `@fontsource-variable/plus-jakarta-sans` (token `--font-sans`).
- **Acento editorial**: **Instrument Serif** (400 y 400 itálica, subconjunto latino, `@fontsource/instrument-serif/latin-400*.css`; ~42 KB), token `--font-display`. Se usa en cursiva y sin negrita para una palabra del titular, números de pasos y comillas grandes.
- Títulos: `font-extrabold tracking-[-0.035em]`/`tracking-[-0.04em]`. La palabra de acento se escribe así: `<em className="font-display font-normal italic text-primary">…</em>` (en oscuro, `text-accent-light`).

Escala usada en la web pública:

| Elemento | Clases orientativas |
|---|---|
| H1 portada | `text-[2.65rem] sm:text-6xl lg:text-7xl xl:text-[5.2rem] leading-[0.98] tracking-[-0.04em]` |
| H1 páginas internas | `text-[2.5rem] sm:text-5xl lg:text-6xl xl:text-7xl leading-none tracking-[-0.04em]` |
| Palabra de acento del H1 | `block font-display text-[1.1em] font-normal italic leading-[0.95]` |
| H2 de sección | `text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.04] tracking-[-0.035em]` |
| Título de tarjeta | `text-lg sm:text-xl font-extrabold tracking-[-0.02em]` |
| Cuerpo | `text-base sm:text-lg leading-relaxed` |
| Texto secundario | `text-sm sm:text-[15px] leading-relaxed text-ink/60` |
| Etiqueta de sección (eyebrow) | `text-[11px] font-bold uppercase tracking-[0.24em] text-ocean` (o `text-aqua` sobre oscuro) precedida de una línea degradada `from-teal to-coral` |

## 4. Espaciado, radios y sombras

- Contenedor: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Secciones: `py-20 lg:py-28` en la web pública; separación entre bloques `gap-4`/`gap-6`.
- Radios: **botones, chips e inputs `rounded-xl`/`rounded-2xl`**; tarjetas `rounded-[1.75rem]`/`rounded-[2rem]`; imágenes destacadas y bandas `rounded-[2.25rem]`/`rounded-[2.5rem]`. Los únicos elementos tipo píldora (`rounded-full`) son badges decorativos no interactivos, contadores y avatares.
- Sombras: con color y tinte de la acción, p. ej. `shadow-[0_16px_36px_-14px_rgba(255,107,74,0.65)]` en la acción principal y `shadow-[0_18px_40px_-30px_rgba(7,24,38,0.4)]` en tarjetas. Hover: `-translate-y-1.5` y sombra más profunda.
- Bordes: `border border-ink/[0.06]` sobre superficies claras; `border-white/10` sobre oscuras.
- Retículas y puntos: `bg-grid-fade` (retícula tenue difuminada para bandas oscuras) y `bg-dots-light` (puntos para secciones claras).

## 5. Componentes

### Botones

Los estilos viven en `index.css` (`@layer components`) y el chip de icono en `components/ui/Button.tsx` (`ButtonIcon`). **Nunca son píldoras**: son rectángulos redondeados (`rounded-2xl`; `rounded-xl`/`rounded-2xl` en tamaños `sm`/`lg`) con degradado, luz interior, resplandor de color y un brillo diagonal que barre el botón al pasar el cursor. El icono va dentro de un chip translúcido que se desliza 3 px en la dirección de la acción.

| Clase | Aspecto | Uso |
|---|---|---|
| `.btn .btn-ember` | Degradado coral → ámbar, texto oscuro, resplandor cálido | Acción principal: "Reservar cita", "Reservar", "Escríbenos por WhatsApp" en bandas oscuras, "Limpiar filtros" en vacío. |
| `.btn .btn-ocean` | Degradado océano, texto blanco, resplandor azul | Acción afirmativa secundaria: "Reintentar". |
| `.btn .btn-glass` | Vidrio `bg-white/6` con borde `white/16`, texto blanco | Acción secundaria sobre fondos oscuros (WhatsApp en hero, "Ver en Google Maps"). |
| `.btn .btn-outline` | Blanco, borde `ink/10`, texto `ink` | Acción neutra sobre fondos claros ("Limpiar filtros"). |
| `.btn-sm` / `.btn-lg` | Tamaños (por defecto mediano) | `sm` en navbar, tarjetas y filtros; `lg` en héroes y bandas CTA. |

Modificadores: `.btn-icon-left` invierte la dirección del chip en hover. Para ancho completo en móvil se añade `w-full sm:w-auto`. Los tamaños táctiles se mantienen ≥ 40 px.

### Layout

- **Navbar** (`components/layout/Navbar.tsx`): fija, transparente sobre la portada oscura; al hacer scroll (> 24 px) o con el menú abierto toma `bg-night/85 backdrop-blur-xl` con borde `white/10`. Enlaces con subrayado degradado `aqua → teal → ember` en la página activa y barra de progreso de lectura (`useScroll` + `useSpring`) en el borde inferior. CTA "Reservar cita" (`.btn-ember .btn-sm`). En móvil, botón `rounded-xl` con `aria-expanded`/`aria-controls`, panel desplegable oscuro con enlaces numerados, CTA y datos de contacto; cierre con Escape o al pulsar un enlace.
- **Logo** (`components/layout/Logo.tsx`): icono `Activity` en cuadrado degradado `ocean → primary → teal` con resplandor y rotación leve en hover + wordmark "FisioMarca" (en oscuro, "Marca" con `text-accent-light`). Variante `inverted` para navbar y pie.
- **Footer**: fondo `night` con hilo degradado superior, aurora inferior, cuatro columnas (marca y redes, contacto, navegación, ubicación) y una marca de agua tipográfica gigante "FisioMarca" en degradado tenue sobre la línea de copyright.
- **Layout**: enlace "Saltar al contenido", navbar, `main` con `id="contenido"` y footer; `overflow-x-clip` para contener halos decorativos.

### Web pública

- **Portada** (`HomePage`): hero oscuro con auroras animadas, retícula difuminada, badge con punto pulsante, titular con palabra en serif degradada, dos CTA, fila de estadísticas (45 min, especialidades y tratamientos desde la API) y composición de imagen con chip de vidrio flotante, mini-testimonio flotante y sello circular giratorio (SVG `textPath`). Debajo, grilla bento de beneficios superpuesta al hero (tarjeta destacada océano + dos tarjetas blancas), cinta de especialidades en bucle (`animate-marquee`, se pausa en hover), servicios destacados, banda oscura de categorías en grilla bento (primera categoría 2×2), pasos con números serif delineados, carrusel de testimonios con scroll-snap y controles, y `CtaBand`.
- **Sección con encabezado** (`SectionHeading`): eyebrow con línea degradada + título (`ReactNode`, admite la palabra en serif) + descripción y acción opcional a la derecha; variantes centrada y `dark`.
- **Reveal** (`Reveal`): entrada al hacer scroll (opacidad 0→1 y 24 px, 0,65 s, `once`). Con `prefers-reduced-motion` se desactiva el desplazamiento y la duración.
- **Tarjeta de servicio** (`ServiceCard`): imagen 4:3 con zoom y oscurecido inferior, chip de categoría en vidrio, precio en placa blanca sobre la imagen, duración "Sesión de 45 minutos", título, descripción de hasta 3 líneas y botón `.btn-ember .btn-sm` a ancho completo con enlace `wa.me`.
- **Página de servicios** (`ServicesPage`): hero oscuro compacto, tarjeta de filtros blanca superpuesta (`-mt-20`) con buscador `rounded-2xl`, deslizador de precio estilizado (`.range`, pista degradada con relleno según el valor), chips de categoría `rounded-xl` con `aria-pressed` y estado activo en degradado océano, botón "Limpiar filtros". Los filtros viven en la URL (`q`, `categoria`, `precio`), con debounce de 350 ms. Debajo: contador `aria-live`, grilla de tarjetas y banda oscura de ayuda con CTA de WhatsApp.
- **Estados**: esqueletos (`ServiceCardSkeleton` y bloques `animate-pulse`) durante la carga, `ErrorState` con reintento y estado vacío con `SearchX`, título grande y acción para limpiar filtros.
- **Nosotros** (`AboutPage`): hero oscuro con datos de la clínica; "Quiénes somos" con imagen enmarcada y tarjeta flotante; pilares en grilla asimétrica (Valores destacada en océano); enfoque con imagen y lista numerada; instalaciones en mosaico (primera imagen 2×2) y tarjeta oscura de ubicación con CTA a Google Maps.
- **404** (`NotFoundPage`): sección oscura a pantalla completa con "404" serif gigante de fondo, badge, titular y dos CTA.
- **Banda CTA** (`CtaBand`): panel oscuro redondeado con auroras, badge, titular con palabra serif degradada, descripción y botones "Reservar cita" (`.btn-ember .btn-lg`) y "Escríbenos por WhatsApp" (`.btn-glass .btn-lg`).

### Panel de administración (porción 4)

Reutilizará los mismos tokens y patrones: encabezados con `SectionHeading`, tarjetas blancas `rounded-[1.75rem] border-ink/[0.06]`, botones `.btn` (`.btn-ember` para acciones principales, `.btn-ocean`/`.btn-outline` para secundarias), inputs `rounded-2xl` y tablas con estados vacíos claros. Los gráficos usarán la paleta `primary`, `teal`, `coral` e `ink/20`.

## 6. Movimiento

- Librería: `motion` (`motion/react`) para revelados, flotación de chips y barra de progreso; CSS para auroras, cinta, sello giratorio y brillo de botones.
- Solo se animan opacidad, `transform` y sombras; nunca propiedades de layout costosas.
- Duraciones: 200–350 ms en menús y hover; 650 ms en revelados; retardos escalonados de 40–80 ms entre tarjetas; flotación de chips de 5,5–6,5 s; auroras de 18 s alternas.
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
- Foco visible en dos tonos: `outline-ocean` sobre fondos claros y `outline-aqua` dentro de secciones `bg-night` (regla `[class*="bg-night"] :focus-visible`).
- `aria-expanded`/`aria-controls` en el menú móvil, `aria-pressed` en chips de categoría, `aria-live="polite"` en el contador de resultados, `role="alert"` en errores.
- Campos con `<label>` asociado (`htmlFor`/`id`); el deslizador incluye `aria-valuetext` en soles.
- Enlace "Saltar al contenido" como primer elemento enfocable.

## 9. Imágenes

- Origen: imágenes del monolito original, optimizadas a **WebP** (calidad 76–80, ancho máximo 1600 px en el hero y 800 px en servicios).
- Peso total actual: ~650 KB para 26 imágenes (antes ~5,5 MB).
- Rutas públicas: `frontend/public/images/{home,services,stories,nosotros}/…`.
- Carga diferida (`loading="lazy" decoding="async"`) salvo la imagen principal de la portada (`fetchPriority="high"`).
- Las imágenes de servicios se referencian desde la API con ruta relativa (`/images/services/…`), por lo que el frontend y la API comparten el mismo origen.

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
