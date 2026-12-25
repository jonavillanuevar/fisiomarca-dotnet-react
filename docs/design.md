# Guía de diseño — FisioMarca

Esta guía resume el lenguaje visual de la SPA. Los tokens están en `frontend/src/index.css` (Tailwind CSS v4, bloque `@theme`) y se usan directamente como utilidades (`bg-primary`, `text-ink`, `bg-teal/10`…).

## 1. Principios

- **Cercano y profesional**: transmite salud y confianza sin parecer una plantilla genérica.
- **Limpio y legible**: superficies claras (`mist`) con un color principal sereno (`primary`), acentos cálidos (`coral`) y frescos (`teal`).
- **Consistente en las porciones**: el panel de administración (porción 4) reutilizará los mismos tokens, tipografía y componentes base.
- **Movimiento sutil**: las animaciones acompañan la lectura; nunca bloquean ni distraen. Se respeta `prefers-reduced-motion`.
- **Accesible por defecto**: contraste, foco visible, semántica y navegación con teclado.

## 2. Paleta y tokens

| Token | Hex | Uso principal |
|---|---|---|
| `ink` | `#0F2233` | Texto principal, secciones oscuras, pie de página. |
| `primary` | `#0B6E8F` | Marca, botones primarios, enlaces y estados activos. |
| `primary-dark` | `#08556F` | Hover de botones primarios. |
| `teal` | `#19B3A6` | Acento fresco: iconos, subrayado activo, degradados y focos. |
| `coral` | `#FF7A59` | Acento cálido: iconos decorativos, alertas suaves. |
| `mist` | `#F6FAFB` | Fondo general de la aplicación. |
| `white` | `#FFFFFF` | Tarjetas y superficies elevadas. |

Reglas de uso:

- El texto principal es `ink`; el texto secundario usa `ink/65` o `ink/70` (nunca menos de `ink/50` para información relevante).
- Sobre fondos oscuros (`ink`), el texto es blanco o `white/65`; los acentos usan `teal`.
- El color `coral` se reserva para acentos puntuales; no se usa como fondo de texto.
- Los botones primarios usan `bg-primary text-white` con hover `bg-primary-dark`.
- Los estados de error usan `coral` con fondos muy suaves (`bg-coral/5`, `border-coral/20`).

## 3. Tipografía

- Familia: **Plus Jakarta Sans Variable**, autoalojada con `@fontsource-variable/plus-jakarta-sans` (sin CDN).
- Token: `--font-sans`.
- Títulos: `font-extrabold tracking-tight`.
- Escala usada en la web pública:

| Elemento | Clases orientativas |
|---|---|
| H1 portada | `text-4xl sm:text-5xl xl:text-6xl leading-[1.06]` |
| H1 páginas internas | `text-3xl sm:text-4xl lg:text-5xl` |
| H2 de sección | `text-3xl sm:text-4xl` |
| Título de tarjeta | `text-lg font-bold tracking-tight` |
| Cuerpo | `text-base leading-relaxed` |
| Texto secundario | `text-sm leading-relaxed text-ink/65` |
| Etiqueta de sección (eyebrow) | `text-xs font-bold uppercase tracking-[0.2em] text-primary` (o `teal` sobre oscuro) |

## 4. Espaciado, radios y sombras

- Contenedor: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Secciones: `py-16 lg:py-24` (o `py-20`); separación entre bloques `gap-6`/`gap-10`.
- Radios: `rounded-full` en botones, chips e inputs; `rounded-2xl`/`rounded-3xl` en tarjetas; `rounded-[2rem]`/`rounded-[2.5rem]` en imágenes destacadas y bandas.
- Sombras: suaves y con color `ink` (`shadow-sm shadow-ink/5`); hover en tarjetas `hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10`.
- Bordes: `border border-ink/5` sobre superficies claras; `border-white/10` sobre oscuras.

## 5. Componentes

### Layout

- **Navbar** (`components/layout/Navbar.tsx`): fija, con `backdrop-blur` y fondo `bg-mist/85`. Marca tipográfica a la izquierda, enlaces con subrayado `teal` en la página activa y CTA "Reservar cita". En móvil, botón hamburguesa con `aria-expanded`/`aria-controls`, panel animado y cierre con Escape o al pulsar un enlace.
- **Logo** (`components/layout/Logo.tsx`): marca tipográfica "FisioMarca" con icono `Activity` en un cuadrado degradado `primary → teal`. Variante `inverted` para el pie.
- **Footer**: fondo `ink`, cuatro columnas (marca y redes, contacto, navegación, ubicación) y línea inferior con copyright.
- **Layout**: enlace "Saltar al contenido", navbar, `main` con `id="contenido"` y footer.

### Web pública

- **Botones**: primario (`bg-primary text-white rounded-full`), secundario claro (`bg-white border border-ink/10`), fantasma sobre oscuro (`border-white/40 text-white`) y enlace de texto con icono `ArrowRight`.
- **Sección con encabezado** (`SectionHeading`): eyebrow + título + descripción y acción opcional a la derecha (`md:flex-row md:items-end md:justify-between`); variante centrada y variante `dark`.
- **Reveal** (`Reveal`): animación de entrada al hacer scroll (opacidad 0→1 y desplazamiento de 18 px, 0,5 s, `once`). Con `prefers-reduced-motion` se desactiva el desplazamiento y la duración.
- **Tarjeta de servicio** (`ServiceCard`): imagen 4:3 con zoom suave al hover, chip de categoría, título, descripción de hasta 3 líneas, precio en `S/`, duración "45 min" y botón "Reservar" con enlace `wa.me`.
- **Filtros de servicios**: campo de búsqueda con icono y botón de limpiar, deslizador de precio máximo (`accent-primary`), chips de categoría con `aria-pressed` y botón "Limpiar filtros". Los filtros viven en la URL (`q`, `categoria`, `precio`).
- **Estados**: esqueletos (`ServiceCardSkeleton` y bloques `animate-pulse`) durante la carga, `ErrorState` con reintento y estado vacío con `SearchX` y acción para limpiar filtros.
- **Banda CTA** (`CtaBand`): degradado `primary → teal`, título, descripción y botones "Reservar cita" y "Escríbenos por WhatsApp".

### Panel de administración (porción 4)

Reutilizará los mismos tokens y patrones: encabezados con `SectionHeading`, tarjetas blancas `rounded-3xl border-ink/5`, botones primarios y tablas con estados vacíos claros. Los gráficos usarán la paleta `primary`, `teal`, `coral` e `ink/20`.

## 6. Movimiento

- Librería: `motion` (`motion/react`).
- Solo se animan opacidad y pequeños desplazamientos; nunca se animan propiedades de layout costosas.
- Duraciones: 200 ms en menús, 300–500 ms en hover y revelados; retardos escalonados de 50–80 ms entre tarjetas.
- `useReducedMotion` en componentes React y regla CSS global para `prefers-reduced-motion: reduce`.
- El desplazamiento al cambiar de ruta es instantáneo (`ScrollToTop`), sin animación.

## 7. Responsive

- Breakpoints estándar de Tailwind (`sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px).
- Móvil primero: una columna, tarjetas a ancho completo, menú hamburguesa.
- `sm`: dos columnas de tarjetas; `lg`: tres columnas y layouts de 12 columnas en portada y "Nosotros".
- Las imágenes destacadas usan `aspect-[4/3]` en móvil y proporciones más verticales en escritorio.
- Objetivo mínimo de área táctil: 40–44 px en botones e iconos.

## 8. Accesibilidad

- Un solo `h1` por página; jerarquía de `h2`/`h3` sin saltos.
- Enlaces e iconos con texto o `aria-label`; iconos decorativos con `aria-hidden="true"`.
- Imágenes informativas con `alt` descriptivo; las decorativas con `alt=""`.
- Foco visible global (`outline-2 outline-offset-2 outline-teal`).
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

## 11. Mapa de archivos del frontend

```
frontend/
├── public/
│   ├── favicon.svg
│   └── images/{home,services,stories,nosotros}/
└── src/
    ├── App.tsx                 # Rutas de React Router
    ├── index.css               # Tailwind + tokens + estilos base
    ├── main.tsx                # Fuente, estilos y montaje
    ├── components/
    │   ├── catalog/            # ServiceCard, ServiceCardSkeleton
    │   ├── layout/             # Layout, Navbar, Footer, Logo, ScrollToTop
    │   └── ui/                 # Reveal, SectionHeading, ErrorState, CtaBand, SocialIcons
    ├── lib/                    # api, useApi, constants, format
    ├── pages/                  # HomePage, ServicesPage, AboutPage, NotFoundPage
    └── types/                  # Tipos del catálogo (espejo de los DTOs)
```
