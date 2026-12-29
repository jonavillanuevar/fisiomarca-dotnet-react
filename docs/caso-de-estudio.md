# Caso de estudio — FisioMarca: de un monolito MVC a una aplicación full stack en porciones verticales

## 1. Resumen

**FisioMarca** es una aplicación de gestión para una clínica de fisioterapia en Los Olivos, Lima
(Perú). Permite a los visitantes explorar el catálogo de servicios, a los clientes registrarse y
reservar hasta tres servicios por cita, y al equipo administrativo gestionar servicios, reservas,
clientes y reportes con indicadores de negocio.

Este caso de estudio documenta cómo se pasó del **monolito ASP.NET Core MVC + MySQL** original
(conservado en los primeros commits del repositorio) a una aplicación con **API REST .NET 10 +
SPA React 19 + SQL Server 2025**, manteniendo el diseño de interfaz v2, y cómo se añadieron
calidad, integración continua, pruebas E2E y un despliegue reproducible con Docker.

| Aspecto | resultado |
|---|---|
| Backend | .NET 10, Clean Architecture en 5 proyectos, EF Core 10, SQL Server 2025 |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, motion, Chart.js, FullCalendar |
| Pruebas | **194 tests** .NET (unitarios, integración con SQL Server real y arquitectura) + **8 tests E2E** Playwright (escritorio y móvil) |
| Accesibilidad | Auditoría `axe-core` (WCAG 2.0/2.1 A y AA) sin violaciones en web pública y panel (tema claro y oscuro) |
| Entrega | Docker Compose (desarrollo y demo producción), CI en GitHub Actions, imágenes en GHCR y despliegue por SSH |
| Rendimiento | Carga diferida por rutas: el bundle inicial bajó de ~1 056 kB a **~453 kB** (146,8 kB gzip) |

## 2. Punto de partida y problemas

El monolito original concentraba todo en una aplicación MVC con Razor y MySQL. El análisis
funcional AS-IS (`docs/funcional/01-analisis-as-is.md`) identificó limitaciones que guiaron la
reimplementación:

- **Cuentas y sesión frágiles**: contraseñas con SHA-256 sin sal, sesión por cookie y un
  administrador identificado por un correo fijo en el código.
- **Agenda sin reglas sólidas**: la disponibilidad dependía de la duración actual del servicio,
  no había control de concurrencia y las citas simultáneas podían solaparse.
- **Datos y despliegue acoplados**: MySQL y la aplicación en un mismo bloque, sin entorno
  reproducible ni datos semilla separados de datos reales.
- **Reportes solo en PDF** y sin indicador de ingresos; sin pruebas automatizadas ni integración
  continua.

Estas limitaciones se convirtieron en requisitos TO-BE acordados en
`docs/funcional/03-especificacion-tobe.md`.

## 3. Estrategia: porciones verticales

En lugar de reescribir todo a ciegas, el proyecto se construyó en **cinco porciones verticales**.
Cada una atravesaba todas las capas (dominio, aplicación, infraestructura, API y frontend) y
terminaba con criterios de aceptación demostrables y tests en verde.

| Porción | Aporte principal |
|---|---|
| 1 · Sitio público y catálogo | Portada, catálogo con búsqueda/filtros reflejados en la URL, API de catálogo, datos semilla e integración con SQL Server real. |
| 2 · Cuentas y seguridad | Identity, roles `Admin`/`Cliente`, JWT + refresh token rotativo en cookie `HttpOnly`, rate limiting, recuperación de contraseña y perfil. |
| 3 · Reservas del cliente | Carrito sin cantidades (máx. 3 servicios), disponibilidad real, reserva múltiple atómica, cancelación y reprogramación con regla de 24 h. |
| 4 · Panel de administración | Layout propio con sidebar y tema claro/oscuro, dashboard con Ingresos (S/), Chart.js, FullCalendar, CRUD de servicios, clientes con métricas, reservas con filtros/paginación/acciones, exportación PDF y Excel. |
| 5 · Cierre | Carga diferida de rutas, 8 tests E2E con Playwright, CI, publicación en GHCR, compose de demo tipo producción, base limpia reproducible, README, guía de despliegue y este caso de estudio. |

## 4. Arquitectura

```
Navegador
   │  HTTPS / HTTP
   ▼
web (nginx + React compilado)  ──/api──▶  api (.NET 10, Clean Architecture)  ──▶  db (SQL Server 2025)
```

### 4.1 Backend: Clean Architecture

| Proyecto | Responsabilidad | Regla |
|---|---|---|
| `FisioMarca.Domain` | Entidades, enums y reglas puras de agenda y reservas | No depende de nada |
| `FisioMarca.Application` | Casos de uso, DTOs, puertos (`IEmailSender`, `ICurrentUser`, etc.) | Solo depende de Domain |
| `FisioMarca.Infrastructure` | EF Core/SQL Server, Identity, JWT, PDF, Excel, correo, seed | Implementa puertos de Application |
| `FisioMarca.Api` | Controladores delgados, validación, DI, CORS y manejo de errores | Compone todo |
| `tests/FisioMarca.Tests` | Unitarios, integración HTTP y arquitectura | Verifica las reglas de dependencia |

Las entidades nunca salen de la API: se usan DTOs y mapeo manual con métodos de extensión. Las
reglas de negocio críticas (franjas, feriados, ventana de 24 h, estados) viven en `Domain` y se
prueban sin base de datos; los controladores solo traducen HTTP a comandos y resultados.

### 4.2 Decisiones de agenda que resuelven el problema del monolito

- **Cita fija de 45 minutos**; inicios cada 30 minutos dentro de 07:00–11:00 y 14:00–18:00
  (la última cita termina antes de las 12:00 y de las 19:00, sin cruzar el receso del mediodía).
- **Lunes a viernes**, con feriados nacionales del Perú bloqueados y una tabla `Holidays`
  editable en base de datos.
- **Zona horaria `America/Lima`** (UTC-5, sin horario de verano) centralizada con `TimeProvider`;
  las fechas se guardan en UTC y la SPA las presenta en hora de Lima.
- **Reserva múltiple atómica**: hasta 3 servicios por reserva (máx. 135 min), una cita
  independiente por servicio; si alguna no cabe, no se crea ninguna; un cuarto servicio responde
  `400`.
- **Concurrencia real**: la transacción toma un bloqueo de aplicación (`sp_getapplock`) sobre la
  franja, de modo que dos solicitudes simultáneas no pueden reservar el mismo horario. Los tests
  de integración lo comprueban con peticiones concurrentes reales.
- **Instantánea de precio**: cada cita congela nombre y precio del servicio; al reprogramar se
  actualiza al precio vigente.
- **Estados irreversibles**: `Programada → Atendida` (solo admin, cuando ya pasó la hora de
  inicio) o `Programada → Cancelada`. El cliente cancela o reprograma con al menos 24 horas de
  anticipación; el admin está exento. Acceder a una cita ajena responde `404`.

### 4.3 Seguridad y sesión

- ASP.NET Core Identity con roles `Admin` y `Cliente`; registro abierto con email único y
  política de contraseña (8+ caracteres, mayúscula, minúscula y dígito).
- **JWT de acceso de 15 minutos** guardado solo en memoria en la SPA + **refresh token de 7 días**
  en cookie `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS y ruta `/api/auth`. El refresh se guarda
  hasheado, rota en cada renovación y detecta reutilización.
- Logout con revocación; cambiar o restablecer la contraseña invalida todas las sesiones.
- **Rate limiting** en login: 5 intentos fallidos por minuto por IP + correo (`429` con
  `Retry-After`).
- Recuperación de contraseña con token de Identity de 2 horas y un solo uso; el envío pasa por
  `IEmailSender`: log en desarrollo/tests y SMTP configurable por variables de entorno en
  despliegue.
- CORS limitado al origen público (`App:FrontendUrl`); OpenAPI/Scalar solo en `Development`; sin
  trazas de pila en producción; secretos fuera del repositorio.

### 4.4 Frontend: identidad v2 y panel propio

El frontend React es el único del repositorio y aplica una identidad visual propia: azul marino
profundo (`navy`), azul eléctrico, superficies claras (`mist`), tipografía **Manrope Variable**
autoalojada, botones píldora, tarjetas redondeadas y movimiento con intención (tilt, parallax,
spotlight, contadores animados) respetando `prefers-reduced-motion`.

Aspectos destacados:

- **Catálogo** con búsqueda, filtro por categoría y precio máximo; el estado de los filtros se
  refleja en la URL (enlaces compartibles y navegación hacia atrás).
- **Carrito sin cantidades** (un servicio por tipo, máximo 3) persistido en `localStorage`.
- **Checkout** con disponibilidad real, franjas agrupadas en mañana/tarde y confirmación de la
  reserva múltiple; login/registro devuelven al checkout conservando el carrito.
- **Mis reservas** con cancelación confirmada y reprogramación en línea.
- **Panel de administración** como aplicación dedicada: layout propio con sidebar navy agrupado,
  drawer animado en móvil, toggle de tema claro/oscuro persistente y transiciones entre páginas.
  - Dashboard con rango Hoy/Semana/Mes/Personalizado, tarjeta destacada de **Ingresos (S/)**,
    KPIs con contadores, gráficas Chart.js clicables, FullCalendar con modal de detalle y
    próximas 24 horas con enlace `wa.me`.
  - Servicios en tabla/tarjetas con paginación de 9 por página y formulario modal.
  - Reservas con filtros, acciones (reprogramar, marcar atendida, cancelar, avisar por WhatsApp),
    exportación PDF/Excel y **paginación real en SQL** (10 por página, máximo 50, página fuera de
    rango ajustada a la última).
  - Clientes con métricas y **paginación real en SQL**; Reportes con vista previa y descargas;
    Configuración con perfil y cambio de contraseña.
- **Tema oscuro del panel** resuelto con overrides CSS bajo `html[data-admin-theme='dark']` y
  adaptación de colores de Chart.js y FullCalendar; contrastes revisados en ambos temas.
- **Solo enlaces `wa.me`** para WhatsApp, con mensaje precargado y sin mensajería automática. El
  pago en línea queda fuera de alcance: se coordina en el centro.

### 4.5 Base de datos y datos demo

SQL Server 2025 con migraciones de EF Core aplicadas al arrancar. La semilla es idempotente y
deja la base lista para una demo:

- 5 categorías y 14 servicios reales del catálogo original con imágenes optimizadas.
- Feriados nacionales de Perú para 2026–2027.
- Cuentas demo públicas: `admin@demo.com` / `Admin1234` y `cliente@demo.com` / `Cliente1234`.
- **14 clientes ficticios** `@demo.com` (contraseña `Cliente1234`) y alrededor de 140 citas de
  ejemplo repartidas en los últimos 4 meses y los próximos días hábiles, con estados `Atendida`,
  `Cancelada` y `Programada`, para que dashboard, calendario, filtros y paginación tengan datos
  representativos.

Con una base vacía, la aplicación arranca solo con estos datos; ejecutar la suite E2E añade
registros de prueba, por lo que se documenta un reset (`scripts/reset-demo.ps1` /
`scripts/reset-demo.sh`) para dejar la demo limpia.

## 5. Calidad y pruebas

### 5.1 Backend

**194 tests** organizados por tipo:

- **Arquitectura**: las capas internas no referencian ASP.NET Core, EF Core ni capas externas.
- **Unitarios**: reglas de agenda, política de contraseñas, casos de uso de cuentas, reservas,
  catálogo, dashboard, administración de servicios, reservas y clientes (con dobles y
  `TimeProvider` falsos).
- **Integración HTTP**: `WebApplicationFactory` + **SQL Server 2025 real con Testcontainers**
  (la misma imagen que usa Docker Compose). Cubren catálogo, autenticación y roles, refresh
  tokens, rate limiting, recuperación, disponibilidad, reserva múltiple, concurrencia real,
  cancelación/reprogramación, permisos, dashboard, exportaciones PDF/Excel y paginación.

### 5.2 Frontend y E2E

- `npm run build` (TypeScript + Vite) y `npm run lint` (oxlint) sin errores.
- **8 tests E2E con Playwright** contra la pila completa Docker Compose:
  - Web pública: portada, catálogo con búsqueda/filtros y URL, nosotros, 404 y validaciones de
    login.
  - Flujo de cliente: dos servicios al carrito → registro → checkout → reserva múltiple →
    cancelar una cita → reprogramar la otra → persistencia tras recargar → un cliente no entra al
    panel.
  - Panel admin: dashboard con KPIs/Chart.js/FullCalendar, tema oscuro persistente, reservas con
    paginación real y filtros, exportación PDF, alta/desactivación de servicio, clientes con
    búsqueda, descarga Excel y configuración.
  - Móvil (390 × 844): menú público y drawer del panel, reservas en tarjetas con paginación,
    clientes y ausencia de scroll horizontal.
- La suite se ejecutó en local contra la pila de desarrollo y contra `docker-compose.demo.yml`
  (API en `Production`, base limpia, CSP activa): **8/8 en verde** en ambos casos.

### 5.3 Accesibilidad

Se auditó con `axe-core` (WCAG 2.0/2.1 A y AA) la web pública y todas las rutas del panel en
tema claro y oscuro: **0 violaciones**. Se corrigieron contrastes de botones y textos
secundarios, se limpiaron atributos ARIA inválidos de FullCalendar y se añadieron etiquetas
descriptivas a las gráficas. Los modales y drawers cierran con `Escape`, el foco es visible y las
animaciones respetan `prefers-reduced-motion`.

### 5.4 Integración continua

`.github/workflows/ci.yml` define cuatro jobs:

1. **backend**: restaura, compila en Release y ejecuta los 194 tests (Testcontainers con Docker
   disponible en el runner); publica el archivo TRX.
2. **frontend**: `npm ci`, `npm run lint` y `npm run build`.
3. **e2e**: `docker compose up -d --build`, espera a `/api/health`, instala Chromium y ejecuta
   Playwright; sube el reporte HTML y los logs como artefactos y limpia la pila.
4. **publish** (solo push a `main` o ejecución manual): publica las imágenes de API y web en GHCR
   con `latest` y `sha-<commit>`.

`.github/workflows/deploy-demo.yml` se dispara cuando CI termina en verde en `main` (o a mano),
comprueba los secretos, despliega por SSH con `docker-compose.demo.yml` fijando la imagen al
commit probado y verifica la salud pública. Si faltan secretos, termina en verde con un aviso.

## 6. Rendimiento y entrega

- **Carga diferida de rutas**: la portada y el layout público se cargan en el bundle inicial; el
  resto de páginas y todo el panel (con Chart.js y FullCalendar) se descargan bajo demanda con
  `React.lazy` y `Suspense`, mostrando un indicador accesible (`PageLoading`). El chunk principal
  pasó de ~1 056 kB a ~453 kB (~146,8 kB gzip); las páginas y librerías pesadas quedan en chunks
  independientes que el navegador solo pide al entrar en cada ruta.
- **nginx**: gzip para texto/JS/CSS/JSON/SVG, caché inmutable de un año para `/assets/*` con hash
  y revalidación de `index.html`.
- **Cabeceras de seguridad**: `Content-Security-Policy` (scripts solo del mismo origen, estilos
  inline permitidos por motion/FullCalendar, fuentes `data:` incrustadas por Vite/FullCalendar,
  imágenes `https:` para las que cargue el admin, iframe solo del mapa de Google),
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y
  `Permissions-Policy`. Se verificó con Playwright que la CSP no genera errores de consola en
  ninguna ruta pública ni del panel.
- **Proxy confiable**: `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` y un `map` en nginx que conserva
  `X-Forwarded-Proto` cuando hay TLS externo, para que la cookie de refresh se marque `Secure`
  correctamente en HTTPS.
- **Docker Compose de demo**: `docker-compose.demo.yml` ejecuta la API en `Production` sin
  publicar puertos de API ni base de datos, con `restart: unless-stopped` y comprobación de salud
  de SQL Server; `docker-compose.yml` sigue siendo el entorno de desarrollo/verificación local.

## 7. Despliegue

La demo se despliega en cualquier servidor Linux con Docker y acceso SSH. El procedimiento completo
(secretos, variables, HTTPS con Caddy, reset de base y solución de problemas) está en
[`docs/deploy.md`](deploy.md). En resumen:

1. Definir los secretos `DEMO_HOST`, `DEMO_USER`, `DEMO_SSH_KEY`, `MSSQL_SA_PASSWORD`, `JWT_KEY` y
   `APP_FRONTEND_URL` en GitHub Actions.
2. Hacer push a `main` (o lanzar CI manualmente): se ejecutan tests y E2E y se publican las
   imágenes en GHCR.
3. El workflow **Desplegar demo** copia `docker-compose.demo.yml`, escribe el `.env` del servidor,
   descarga las imágenes del commit y levanta la pila; al final comprueba `/api/health`.
4. Para dejar la base solo con datos semilla: `./scripts/reset-demo.sh --yes` en el servidor o el
   equivalente de `docker compose down -v` + `up -d`.

El despliegue está automatizado y probado localmente con `docker-compose.demo.yml`; para tener una
URL pública solo falta configurar los secretos del servidor elegido. No hay credenciales de
hosting dentro del repositorio ni del entorno de desarrollo, por diseño.

## 8. Lecciones aprendidas

- **Las reglas de negocio primero**: modelar franjas, feriados, ventana de 24 h y estados como
  reglas puras permitió cubrirlas con tests rápidos y reutilizarlas en reservas, reprogramación y
  panel sin duplicar lógica.
- **La concurrencia se prueba, no se supone**: un bloqueo en base de datos y un test con dos
  peticiones simultáneas reales dan más confianza que cualquier comprobación en memoria.
- **La paginación real cambia el diseño**: contar y paginar en SQL obliga a que filtros y página
  sean estado del servidor; el frontend solo conserva los metadatos y retrocede a la página 1 al
  filtrar. Las exportaciones se mantienen sin paginar para incluir todo lo filtrado.
- **Diseñar para la accesibilidad desde el inicio**: los overrides de tema oscuro y los
  componentes propios (paginación, modales, drawer) se auditaron con `axe-core`; corregir al final
  habría sido mucho más costoso.
- **Un entorno de demo reproducible vale tanto como el código**: compose de producción, semilla
  idempotente, reset documentado, imágenes etiquetadas por commit y health checks hacen que
  desplegar sea aburrido, que es lo deseable.

## 9. Fuera de alcance y evolución posible

Quedaron explícitamente fuera: OAuth con Google/Microsoft, mensajería automática o API de
WhatsApp Business, verificación de email, gestión de usuarios desde el panel, CRUD de categorías,
múltiples sedes o agendas por profesional, duración configurable, pasarela de pagos, facturación
electrónica, historias clínicas, app móvil nativa y multi-idioma.

Como evolución natural se podría añadir pago en línea, recordatorios por email/WhatsApp con
opt-in, agenda por profesional, gestión de feriados desde el panel y un entorno de staging con
despliegue previo a producción.
