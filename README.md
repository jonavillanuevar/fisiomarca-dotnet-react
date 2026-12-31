# FisioMarca

[![CI](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/actions/workflows/ci.yml)
[![Desplegar demo](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/actions/workflows/deploy-demo.yml/badge.svg?branch=main)](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/actions/workflows/deploy-demo.yml)

Aplicación de gestión para una clínica de fisioterapia (Lima, Perú): catálogo de servicios, cuentas de clientes, reserva de citas y panel de administración con indicadores.

> **Diseño:** el frontend React usa una identidad propia (v2): azul marino profundo, azul eléctrico, superficies claras, tipografía Manrope, botones píldora, tarjetas redondeadas y animaciones de scroll con tilt, parallax y spotlight. Ver [`docs/design.md`](docs/design.md).
>
> **Estado actual: Porción 6 (pagos en línea) implementada** — sitio público y catálogo, cuentas y seguridad, reservas del cliente, panel de administración completo, cierre (CI, demo, despliegue) y **pagos en línea con Mercado Pago Checkout Pro (API de Orders)**: retención de 15 minutos, reembolsos automáticos, proveedor `Fake` para tests/demo sin internet, pantalla de resultado de pago y métrica **Cobrado (S/)**. La validación manual con el sandbox de Mercado Pago (pago aprobado, reintento tras rechazo, vencimiento de retención, reembolsos total y parcial, cancelación por la clínica y reprogramación) quedó comprobada y el procedimiento está documentado en [`docs/deploy.md`](docs/deploy.md). Las funcionalidades se construyen por porciones verticales; ver el [roadmap](#roadmap).
>
> **Demo en línea:** [https://fisiomarca.flyasp.net](https://fisiomarca.flyasp.net) — publicada en MonsterASP (plan gratis, .NET 10 + SQL Server 2025, HTTPS y pagos con Mercado Pago en modo prueba/sandbox). Los pasos de publicación, actualización manual y activación de Mercado Pago de prueba están en [`docs/deploy-monsterasp.md`](docs/deploy-monsterasp.md); el despliegue alternativo con Docker/SSH está automatizado en [`.github/workflows/deploy-demo.yml`](.github/workflows/deploy-demo.yml) y documentado en [`docs/deploy.md`](docs/deploy.md) (ver [Demo y despliegue](#demo-y-despliegue)).

## Origen del proyecto

FisioMarca empezó como un **monolito ASP.NET Core MVC + MySQL**: una sola aplicación con vistas Razor, catálogo, cuentas, reservas y panel de administración. Ese monolito es el punto de partida del historial de este repositorio (commits [`2163f42`](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/commit/2163f42bec4f0042836c9a97ae7f989d2a43be7b) y [`4e0b66b`](https://github.com/jonavillanuevar/fisiomarca-dotnet-react/commit/4e0b66bc9ca53c07868dee22862288a290a0e48a)) y su análisis funcional está en [`docs/funcional/01-analisis-as-is.md`](docs/funcional/01-analisis-as-is.md).

Este repositorio recoge su **reimplementación y mejora**: la aplicación se separó en una API REST .NET 10 y una SPA React con Clean Architecture, y se corrigieron las limitaciones detectadas en ese análisis.

| | Monolito original (primeros commits) | Esta versión |
|---|---|---|
| Backend | ASP.NET Core MVC | API REST .NET 10 con Clean Architecture |
| Frontend | Vistas Razor + CSS propio | React 19 + Vite + TypeScript + Tailwind CSS v4 |
| Base de datos | MySQL | SQL Server 2025 + EF Core 10 |
| Cuentas y sesión | Sesión por cookie, contraseñas con SHA-256 sin sal, admin por email fijo | Identity + JWT de acceso de vida corta + refresh token en cookie `HttpOnly`, roles `Admin`/`Cliente` |
| Agenda | Disponibilidad según la duración actual del servicio, sin protección ante reservas simultáneas | Cita fija de 45 min, franjas cada 30 min, feriados y control de concurrencia |
| Pagos | Pago coordinado en el centro | **Pago obligatorio en línea** con Mercado Pago Checkout Pro (API de Orders), retención de 15 min, reembolsos automáticos y proveedor `Fake` para tests/demo; al reservar, la franja se paga antes de confirmar |
| Panel | Indicadores y exportación a PDF | Indicadores + **Ingresos (S/)**, **Cobrado (S/)**, estado de pago, calendario, PDF y Excel |
| Calidad | Sin tests ni CI | 197 tests .NET (unitarios, integración con SQL Server real con Testcontainers y arquitectura), 8 E2E con Playwright, auditoría `axe-core` y CI en GitHub Actions |
| Ejecución | Local | Docker Compose de desarrollo y de demo tipo producción (`db`, `api`, `web`), imágenes en GHCR y despliegue por SSH |

## Arquitectura

Clean Architecture en cinco proyectos. Las dependencias apuntan hacia dentro: `Api → Application → Domain`, e `Infrastructure` implementa las interfaces que define `Application`.

| Proyecto | Responsabilidad |
|---|---|
| `src/FisioMarca.Domain` | Entidades, enums y reglas de negocio puras. |
| `src/FisioMarca.Application` | Casos de uso, DTOs e interfaces (puertos). |
| `src/FisioMarca.Infrastructure` | EF Core + SQL Server, Identity, JWT, PDF, seed. |
| `src/FisioMarca.Api` | Controladores, validación de entrada, DI y OpenAPI/Scalar (solo en Development). |
| `tests/FisioMarca.Tests` | Tests unitarios, de integración y de arquitectura. |
| `frontend/` | SPA React + Vite + TypeScript. |

```
Navegador
   │  http://localhost:8080
   ▼
web (nginx + React)  ──/api──▶  api (.NET 10)  ──▶  db (SQL Server 2025)
```

## Qué incluye la porción 1

- **Web pública (React)**: Inicio, Servicios (búsqueda por texto, filtro por categoría y precio máximo, filtros reflejados en la URL), Nosotros (con una sola sede en Los Olivos) y Contacto (formulario que abre WhatsApp), con diseño responsive, animaciones sutiles y enlaces de WhatsApp.
- **API REST**: `GET /api/health`, `GET /api/categories` y `GET /api/services?search=&categoryId=&maxPrice=`.
- **Datos semilla** (idempotentes): 5 categorías y 14 servicios con imágenes optimizadas a WebP.
- **Base de datos**: SQL Server 2025 con EF Core 10; la API aplica migraciones y semilla al arrancar.
- **Tests**: arquitectura, unitarios del caso de uso de catálogo e integración HTTP contra SQL Server 2025 real (Testcontainers).

### Endpoints de la porción 1

| Método y ruta | Descripción |
|---|---|
| `GET /api/health` | Estado de la API. |
| `GET /api/categories` | Categorías activas ordenadas por nombre. |
| `GET /api/services` | Servicios activos de categorías activas. Acepta `search` (texto en nombre, descripción o categoría), `categoryId` y `maxPrice` (soles). |

En desarrollo, la documentación interactiva está en http://localhost:5080/scalar/v1 (OpenAPI en `/openapi/v1.json`). Ejemplo:

```powershell
Invoke-RestMethod "http://localhost:5080/api/services?search=masaje&maxPrice=70"
```

## Qué incluye la porción 2

- **Backend**
  - ASP.NET Core Identity con roles `Admin` y `Cliente`; registro abierto, email único normalizado y contraseña de 8 a 128 caracteres con mayúscula, minúscula y dígito.
  - Sesión con **JWT de acceso de 15 minutos** (la SPA lo guarda solo en memoria) + **refresh token de 7 días** en cookie `HttpOnly` (`fisiomarca_refresh`, `SameSite=Lax`, `Secure` en HTTPS y ruta `/api/auth`). El refresh se guarda hasheado en la base y rota en cada renovación; reutilizar uno anterior devuelve `401`, y si la reutilización es tardía se cierran todas las sesiones del usuario (posible robo de sesión).
  - Logout con revocación; cambiar o restablecer la contraseña cierra todas las sesiones del usuario.
  - Perfil (nombre y teléfono) y cambio de contraseña pidiendo la actual.
  - Recuperación de contraseña con token de Identity de 2 horas y un solo uso, enviado mediante `IEmailSender`: en desarrollo/tests se registra en el log; en despliegue se configura SMTP por variables de entorno.
  - Rate limiting: máximo 5 intentos fallidos de login por minuto por IP + correo, más topes por IP en los endpoints anónimos de cuentas (30 logins y 10 registros/recuperaciones por minuto, configurables con `App:RateLimit:LoginPerMinute` y `App:RateLimit:AccountPerMinute`); al superarse responde `429` con `Retry-After`.
  - Cabeceras de seguridad (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) y, fuera de desarrollo, HSTS.
  - Autorización: `/api/profile` exige sesión y siempre opera sobre el usuario del JWT; `/api/admin/*` exige rol `Admin` (un cliente recibe `403`).
- **Frontend**
  - `/login`, `/registro`, `/recuperar-password`, `/restablecer-password`, `/mi-cuenta` (perfil y cambio de contraseña) y `/admin/*` (panel completo con verificación de rol). La interfaz no muestra cuentas demo; si necesitas entrar como demo, usa las credenciales documentadas más abajo.
  - La sesión se renueva al recargar la página; si el refresh falla, redirige a `/login`. Las rutas privadas están protegidas por sesión y rol.

### Endpoints de la porción 2

| Método y ruta | Descripción | Acceso |
|---|---|---|
| `POST /api/auth/register` | Crea un cliente con rol `Cliente` e inicia sesión automáticamente. | Público (con rate limit por IP) |
| `POST /api/auth/login` | Valida credenciales; devuelve el JWT y coloca la cookie de refresh. | Público (con rate limit por IP + correo y por IP) |
| `POST /api/auth/refresh` | Renueva el JWT con la cookie y rota el refresh token. | Cookie de refresh |
| `POST /api/auth/logout` | Revoca la sesión actual y limpia la cookie. | Público/cookie |
| `POST /api/auth/forgot-password` | Envía el enlace de recuperación si el correo existe; la respuesta es genérica siempre. | Público (con rate limit por IP) |
| `POST /api/auth/reset-password` | Fija la nueva contraseña con el token recibido por correo. | Público con token (con rate limit por IP) |
| `GET /api/profile` | Datos del usuario autenticado. | `Cliente` o `Admin` |
| `PUT /api/profile` | Actualiza nombre y teléfono. | `Cliente` o `Admin` |
| `POST /api/profile/change-password` | Cambia la contraseña pidiendo la actual; cierra las demás sesiones. | `Cliente` o `Admin` |
| `GET /api/admin/health` | Comprobación de acceso al panel. | Solo `Admin` |

### Cuentas demo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@demo.com` | `Admin1234` |
| Cliente | `cliente@demo.com` | `Cliente1234` |

Son públicas por diseño para probar la demo, están documentadas aquí y se crean en la semilla al arrancar la API; la interfaz no las muestra. No reutilices estas contraseñas en un entorno real. La semilla también crea 32 clientes ficticios `@demo.com` (contraseña `Cliente1234`) con citas de ejemplo para alimentar el dashboard, el calendario, los filtros y la paginación.

### Correo de recuperación en desarrollo

Sin SMTP configurado, el enlace de recuperación se escribe en el log de la API (la consola donde corre `dotnet run`). Para enviar correos reales, define `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` y `SMTP_FROM_NAME` (por variables de entorno o user-secrets); no hace falta cambiar código.

## Qué incluye la porción 3

- **Reglas de agenda**
  - Citas fijas de **45 minutos**; inicios cada 30 minutos dentro de mañana (07:00–11:00) y tarde (14:00–18:00), sin cruzar el receso de 12:00 a 14:00.
  - Solo **lunes a viernes**; sábados, domingos y **feriados nacionales del Perú** bloqueados. Los feriados 2026–2027 se siembran de forma idempotente en la tabla `Holidays`.
  - Todos los cálculos de “ya pasó” y de la ventana de **24 horas** usan `America/Lima` (UTC-5) mediante `TimeProvider`; las fechas se guardan en UTC y la SPA las muestra en hora de Lima.
  - Reserva múltiple: **hasta 3 servicios por cita** (máximo 135 min), con **una cita independiente por servicio**, consecutiva y atómica. Si un cuarto servicio se intenta reservar, la API responde `400`; si alguna cita no cabe, no se crea ninguna (`409`). Si dos clientes intentan la misma franja a la vez, solo una reserva prospera (`409` para la otra) gracias a una transacción con `sp_getapplock`.
  - Cada cita congela nombre y precio del servicio. Al **reprogramar** se aplica el precio vigente del servicio y la cita sigue `Programada`.
  - Estados: `Programada → Atendida` (solo admin, cuando la hora de inicio ya pasó) o `Programada → Cancelada`. `Atendida` y `Cancelada` son finales e irreversibles. El cliente cancela o reprograma con **≥ 24 h** de anticipación; el admin está exento y puede marcar como atendida.
  - Acceso por propiedad: si un cliente intenta cancelar o reprogramar una cita ajena, la API responde `404`.
- **Frontend**
  - Carrito de servicios **sin cantidades** y con **máximo 3 servicios por cita** (agregar uno ya presente no lo duplica y un cuarto no se permite), persistido en `localStorage`, con contador en la navbar (el acceso solo aparece cuando hay servicios guardados) y páginas `/carrito` y `/checkout`.
  - En `/checkout` se elige fecha y franja disponible real; el login/registro devuelve al checkout tras autenticarse. Al confirmar se crea la retención y se redirige al pago (porción 6).
  - `/mis-reservas` lista próximas sesiones e historial, con cancelación confirmada y reprogramación en línea (misma validación de disponibilidad).
  - Los enlaces de WhatsApp siguen siendo `wa.me` sin mensajes automáticos. El pago en línea obligatorio y los reembolsos se añadieron en la **porción 6** (ver más abajo).
- **Tests**
  - Unitarios de reglas de agenda (`BookingRulesTests`) y del caso de uso (`AppointmentServiceTests`): reservas múltiples, conflictos, feriados, ventana de 24 h, estados finales, reprogramación con precio vigente y marcado como atendida.
  - Integración HTTP contra SQL Server real (`AppointmentEndpointsTests`): disponibilidad, reserva simple y múltiple, rechazos por fecha/feriado/cierre, concurrencia real de dos solicitudes, cancelación, reprogramación, cita ajena y permisos de admin.

### Endpoints de la porción 3

| Método y ruta | Descripción | Acceso |
|---|---|---|
| `GET /api/appointments/availability?date=YYYY-MM-DD&serviceIds=1,2&excludeAppointmentId=` | Franjas de 30 min para la fecha y hasta 3 servicios (`available`, `occupied`, `past`, `outside`) y motivo de cierre (`past_date`, `weekend`, `holiday`). | Público |
| `GET /api/appointments` | Citas del usuario autenticado, ordenadas por fecha descendente. | `Cliente` o `Admin` |
| `POST /api/appointments` | Crea la reserva con 1 a 3 servicios (`serviceIds`, `date`, `startTime`, `notes` opcional). Devuelve `201` con las citas, totales y rango UTC. | `Cliente` o `Admin` |
| `POST /api/appointments/{id}/cancel` | Cancela una cita `Programada`; valida propiedad y 24 h para clientes. | Dueño o `Admin` |
| `PUT /api/appointments/{id}/reschedule` | Reprograma una cita `Programada` (`date`, `startTime`, `serviceId` opcional); actualiza el precio vigente. | Dueño o `Admin` |
| `POST /api/appointments/{id}/attend` | Marca como `Atendida` una cita `Programada` cuya hora de inicio ya pasó. | Solo `Admin` |

Ejemplo de flujo con `curl`/PowerShell: inicia sesión en `/api/auth/login`, usa el `accessToken` como `Bearer` y consulta primero `/api/appointments/availability`. Los errores devuelven `{ "message": "..." }` con `400`/`403`/`404`/`409` según el caso.

## Panel de administración (porción 4)

Todas las rutas `/api/admin/*` exigen rol `Admin` y las pantallas `/admin/*` están protegidas por sesión y rol. El panel usa un **layout propio de administración** (sin la navbar/footer públicos): sidebar navy con marca, usuario, navegación agrupada (**Principal:** Dashboard · Reservas · Servicios; **Gestión:** Clientes · Reportes; **Sistema:** Configuración), **toggle de tema claro/oscuro** persistente, “Ver web pública” y cerrar sesión; en móvil se abre como menú lateral. El área de trabajo tiene transiciones entre páginas y cabeceras compactas por sección.

### Dashboard (`/admin`)

- **Endpoint:** `GET /api/admin/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD&month=YYYY-MM`. Si no se envía rango, usa el día de hoy en Lima; `month` es opcional y por defecto toma el mes de `from`. Valida fechas, orden del rango, formato de mes y un máximo de 366 días (`400`).
- **Indicadores por rango** (RN-IND-01 a 04):
  - Citas totales, programadas, atendidas y canceladas; tasa de cancelación (con 0 citas es `0 %`).
  - **Ingresos (S/)**: suma de `ServicePrice` de las citas `Atendida` del rango; programadas y canceladas no suman.
  - **Cobrado (S/)**: suma de los pagos aprobados del rango (`Aprobado`/`ReembolsoParcial`) menos lo reembolsado, contando cada orden de pago una sola vez.
  - Reservas por día (barras apiladas con **Chart.js / react-chartjs-2**), top 5 de servicios (barras horizontales con tooltip de citas, atendidas e ingresos) y próximas 24 horas con nombre y teléfono del cliente.
  - **FullCalendar** mensual/semanal/diario con eventos por estado; al hacer clic en una cita se abre un modal de detalle (cliente, teléfono, hora, estado, precio, notas, WhatsApp y acceso a las reservas del día) y al hacer clic en un día se abren sus reservas. Al cambiar de mes se cargan los eventos de ese mes.
- **Frontend:** cabecera con “Gestionar servicios” y “Exportar PDF” del rango activo, selector **Hoy / Semana / Mes / Personalizado** en hora de Lima, KPIs con contadores animados, gráficas Chart.js con animación y clic para filtrar reservas, calendario FullCalendar, próximas 24 horas con enlace `wa.me`, indicador “Actualizado HH:mm” y estados de carga/error/vacío con skeletons.

### Servicios (`/admin/servicios`)

- **Endpoints:** `GET /api/admin/services` (incluye inactivos), `GET /api/admin/categories`, `POST /api/admin/services` y `PUT /api/admin/services/{id}`.
- Validaciones: nombre obligatorio (máx. 150), precio > 0, categoría existente si se indica, descripción/imagen opcionales.
- Tabla de escritorio con miniatura, servicio, categoría, precio, estado y acciones (tarjetas en móvil), con paginación de 9 servicios por página.
- Alta y edición mediante formulario modal; activar/desactivar con un clic. Un servicio inactivo desaparece del catálogo público y de la disponibilidad de reservas, pero se conserva en el panel y en las citas históricas (los nombres/precios de citas son instantáneas).

### Reservas (`/admin/reservas`)

- **Endpoint:** `GET /api/admin/appointments?from=&to=&status=&search=&serviceId=&page=&pageSize=` (por defecto, mes actual en Lima; `page=1`, `pageSize=10`, máximo 50). Devuelve las citas de la página con cliente (nombre, correo, teléfono), servicio, precio, notas, estado de pago (`paymentReference`, `paymentStatus`, `refundedAmount`), permisos de acción (`canCancel`, `canReschedule`, `canAttend`) y metadatos de paginación (`page`, `pageSize`, `totalItems`, `totalPages`). Incluye las citas `PendientePago` (retenciones de 15 min).
- Filtros por rango de fechas, estado (incluye `PendientePago`), servicio y búsqueda por cliente/correo/servicio. Cualquier cambio de filtro vuelve a la página 1; una página fuera de rango se ajusta a la última disponible.
- Acciones por cita reutilizando las reglas ya existentes: **reprogramar** (selector de disponibilidad real con `excludeAppointmentId`), **cancelar** (con confirmación; admin exento de 24 h y con reembolso automático si había pago), **marcar como atendida** (solo si la hora de inicio ya pasó) y **Avisar por WhatsApp** (`wa.me`) solo si el cliente tiene teléfono.
- Tabla en escritorio y tarjetas en móvil.

### Clientes (`/admin/clientes`)

- **Endpoint:** `GET /api/admin/clients?search=&page=&pageSize=` (solo `Admin`; `pageSize` por defecto 10, máximo 50). Devuelve los usuarios con rol `Cliente` con su teléfono, totales de citas (programadas/atendidas/canceladas), ingresos por citas atendidas, próxima cita y última cita, junto con `page`, `pageSize`, `totalItems` y `totalPages`.
- **Frontend:** búsqueda con retardo (vuelve a la página 1), tabla en escritorio y tarjetas en móvil, paginación, enlace “Ver reservas” (abre `/admin/reservas?search=correo`) y “WhatsApp” si el cliente tiene teléfono.

### Reportes (`/admin/reportes`) y Configuración (`/admin/configuracion`)

- **Reportes:** centro de exportación con rango de fechas, vista previa del resumen (Ingresos, Cobrado, citas por estado, tasa de cancelación y top de servicios) y descarga de PDF/Excel del rango.
- **Configuración:** perfil del administrador (nombre y teléfono) y cambio de contraseña con confirmación, dentro del panel.

### Exportaciones

- **Endpoint:** `GET /api/admin/appointments/export?format=pdf|xlsx&from=&to=&status=&search=&serviceId=`. Respeta los filtros activos y **no se pagina**: incluye todas las citas filtradas (no solo la página visible) con el resumen del rango (Ingresos, Cobrado, totales, tasa de cancelación).
- **Excel** con ClosedXML y **PDF** con QuestPDF (fuente Lato incluida por QuestPDF); ambos incluyen cliente, servicio, estado, precio, fecha/hora en Lima y notas.

### Datos de ejemplo y pruebas

- La semilla crea 32 clientes ficticios `@demo.com` con contraseña `Cliente1234` y alrededor de 405 citas de ejemplo repartidas en los últimos 6 meses (Atendida y Cancelada, con más carga los lunes, miércoles y viernes) y en los próximos días hábiles (Programada), sin pisar datos existentes. La demanda se concentra en cervicalgia, lumbalgia, masaje descontracturante y descarga muscular, y la tasa de cancelación ronda el 16 %, como en una clínica real.
- Tests: `DashboardServiceTests`, `AdminCatalogServiceTests`, `AdminAppointmentServiceTests` (unitarios) y `DashboardEndpointsTests`, `AdminPanelEndpointsTests` (integración: permisos, CRUD de servicios, filtros de reservas y exportaciones PDF/Excel).

## Cierre (porción 5)

- **Carga diferida del frontend**: la portada y el layout público van en el bundle inicial; el
  resto de rutas y todo el panel (Chart.js, FullCalendar) se descargan bajo demanda con
  `React.lazy` + `Suspense` y un indicador accesible (`PageLoading`). El chunk principal bajó de
  ~1 056 kB a ~453 kB (146,8 kB gzip). Ver [`docs/design.md`](docs/design.md).
- **Tests E2E con Playwright** (`frontend/e2e/`): 8 pruebas en Chromium de escritorio y móvil
  (390 × 844) contra la pila Docker Compose real: web pública y filtros, registro + carrito de 2
  servicios + checkout + cancelar/reprogramar, permisos de cliente, dashboard con gráficas y
  calendario, tema oscuro persistente, reservas/clientes/servicios, paginación real, exportación
  PDF/Excel, drawer móvil y ausencia de scroll horizontal.
- **Integración continua** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): jobs de
  backend (197 tests, con Testcontainers para la integración), frontend (lint + build), E2E (levanta `db + api + web`,
  ejecuta Playwright y publica reporte y logs) y publicación de imágenes en GHCR (`api` y `web`
  con tags `latest` y `sha-<commit>`) solo si todo pasa en `main`.
- **Demo tipo producción**: [`docker-compose.demo.yml`](docker-compose.demo.yml) ejecuta la API en
  `Production` (sin OpenAPI/Scalar) sin publicar puertos de API ni base de datos; solo nginx
  publica la web. Incluye reinicio automático, healthcheck de SQL Server y SMTP opcional por
  variables de entorno.
- **Base limpia reproducible**: `scripts/reset-demo.ps1` (Windows) y `scripts/reset-demo.sh`
  (Linux) borran contenedores y volumen y levantan la pila con solo datos semilla.
- **Entrega segura**: nginx añade CSP, `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy` y `Permissions-Policy`, gzip, caché inmutable para assets con hash y
  revalidación de `index.html`; conserva `X-Forwarded-Proto` para que la cookie de refresh sea
  `Secure` detrás de un proxy TLS. La CSP se verificó con Playwright sin errores de consola.
- **Accesibilidad**: auditoría `axe-core` (WCAG 2.0/2.1 A y AA) sin violaciones en la web pública
  y en todas las rutas del panel, en tema claro y oscuro.
- **Documentación**: [`docs/deploy.md`](docs/deploy.md) (guía de despliegue paso a paso) y
  [`docs/caso-de-estudio.md`](docs/caso-de-estudio.md) (caso de estudio completo).

### Demo y despliegue

El flujo completo está en [`docs/deploy.md`](docs/deploy.md). En resumen:

1. Configura en GitHub los secretos `DEMO_HOST`, `DEMO_USER`, `DEMO_SSH_KEY`,
   `MSSQL_SA_PASSWORD`, `JWT_KEY` y `APP_FRONTEND_URL` (y `SMTP_*` si quieres correos reales).
2. Haz push a `main` (o lanza **CI** manualmente). Si los cuatro jobs pasan, se publican las
   imágenes en GHCR.
3. El workflow [**Desplegar demo**](.github/workflows/deploy-demo.yml) se dispara al terminar CI
   en `main` (o a mano): copia `docker-compose.demo.yml`, escribe el `.env` del servidor, descarga
   las imágenes del commit, levanta la pila y comprueba `APP_FRONTEND_URL/api/health`. Si faltan
   secretos, termina en verde con un aviso.
4. Para una demo local con la misma configuración:

```powershell
Copy-Item .env.example .env   # define MSSQL_SA_PASSWORD, JWT_KEY y APP_FRONTEND_URL
docker compose -f docker-compose.demo.yml up -d --build   # http://localhost:8080
./scripts/reset-demo.ps1 -Entorno demo -Forzar            # base limpia (solo semilla)
```

Los tests E2E crean datos de prueba; ejecuta el reset después de correr Playwright contra la demo
para dejarla solo con los datos semilla. La guía de despliegue incluye HTTPS con Caddy, el detalle
de secretos/variables, verificación y solución de problemas.

#### Demo publicada en MonsterASP (plan gratis, sin Docker)

La demo pública corre en **MonsterASP** (plan Free, sin Docker): [https://fisiomarca.flyasp.net](https://fisiomarca.flyasp.net).
La guía paso a paso está en [`docs/deploy-monsterasp.md`](docs/deploy-monsterasp.md): al publicar
desde Visual Studio, la API compila React y la sirve ella misma desde `wwwroot` (incluye rutas como
`/servicios` o `/contacto`), aplica las migraciones y siembra la base al arrancar. En la demo
publicada los pagos usan **Mercado Pago en modo prueba (sandbox)** con credenciales de prueba (no se
mueve dinero real; el sandbox solo acepta compradores con correo `@testuser.com`) y HTTPS se activa
por ticket de soporte. La guía incluye cómo activarlo o volver al proveedor `Fake`.

Para actualizar la demo se publica de nuevo desde Visual Studio (el push a `main` no despliega
automáticamente en MonsterASP); la base de datos no se borra al republicar, y los cambios de
variables de entorno se aplican con **Restart application**.

## Pagos en línea (porción 6)

El pago es **obligatorio dentro de la aplicación** (ya no se coordina en el centro) y se procesa con
**Mercado Pago Checkout Pro mediante la API de Orders** (`/v1/orders`).

- **Al reservar** se crea una orden de pago y las citas quedan en estado `PendientePago`, reteniendo
  la franja durante **15 minutos**. El cliente es redirigido al checkout; la web muestra el
  resultado en `/pago/{referencia}`.
- **Retención y vencimiento**: si el pago no se aprueba en 15 minutos, un worker en segundo plano
  libera la franja y cancela las citas pendientes (si el pago llegara tarde y aprobado, se reembolsa
  por completo).
- **Reembolsos automáticos**:
  - El cliente puede cancelar con **24 horas o más** de anticipación: se devuelve automáticamente el
    importe de la cita (total o parcial si la reserva tiene varios servicios; se procesa por el
    monto exacto de cada cita). Con **menos de 24 horas** puede cancelar, pero no hay devolución.
  - El administrador puede cancelar en cualquier momento con devolución automática.
  - **Reprogramar** una cita pagada conserva el servicio y el importe pagado; solo cambia fecha y
    hora. Si no estaba pagada, se aplica el precio vigente.
- **Métrica Cobrado (S/)**: en el dashboard y en los reportes se muestra el dinero realmente cobrado
  en el rango: pagos `Aprobado` o `ReembolsoParcial` menos lo reembolsado, contando cada orden de
  pago una sola vez. **Ingresos (S/)** se mantiene igual (suma de citas `Atendida`). Las
  exportaciones PDF/Excel incluyen el nuevo indicador.
- **Proveedores**:
  - `Fake` (por defecto en desarrollo y en la demo local): no cobra dinero real; simula el checkout
    con botones “Simular pago aprobado / rechazado / dejar pendiente” en `/pago/{referencia}`.
  - `MercadoPago` (por defecto fuera de desarrollo): credenciales solo por `.env` o user-secrets
    (`PAYMENTS_PROVIDER`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`,
    `PAYMENTS_HOLD_MINUTES`, `PAYMENTS_ALLOW_FAKE_IN_PRODUCTION`). El proveedor `Fake` no se permite
    en `Production` salvo `PAYMENTS_ALLOW_FAKE_IN_PRODUCTION=true` (solo demo local).
- **Webhook**: `POST /api/payments/webhook` valida la firma `x-signature` (HMAC-SHA256 con el
  secreto del webhook), consulta la orden real en Mercado Pago y actualiza el estado. Responde
  `200`/`201` en menos de 22 s; Mercado Pago reintenta cada 15 minutos.
- **Seed demo**: cada cita sembrada tiene una orden de pago coherente (`Aprobado`/`Reembolsado`),
  que no llama a ningún proveedor.
- **Endpoints**:
  - `POST /api/appointments` (ahora devuelve también `payment` con `reference`, `checkoutUrl`,
    `expiresAtUtc`, `amount`).
  - `GET /api/payments/{reference}` (estado de la orden con citas y reembolsos; solo su dueño o un
    administrador).
  - `POST /api/payments/{reference}/simulate` (solo con el proveedor `Fake`; cuerpo
    `{ "outcome": "approved" | "rejected" | "pending" }`).
  - `POST /api/payments/webhook` (público, verificado por firma).
- **Tests**: `PaymentServiceTests`, `MercadoPagoWebhookVerifierTests`,
  `MercadoPagoPaymentGatewayTests` (unitarios), `PaymentEndpointsTests` (integración) y la
  adaptación de los E2E a la simulación de pago, la cancelación con reembolso y la reprogramación
  conservando el importe pagado. Total: **197 tests .NET** (140 unitarios + 57 de integración) y
  8 E2E.
- **Guía de validación manual con Mercado Pago (sandbox)**: ver [`docs/deploy.md`](docs/deploy.md),
  sección de pagos. Usa las credenciales de prueba en `.env` (nunca en el chat ni en el repositorio),
  un túnel público para el webhook y un cliente con correo `@testuser.com`.

## Requisitos

- Docker Desktop (para la base de datos, los tests de integración y el modo completo).
- .NET SDK 10 (o superior compatible con `net10.0`).
- Node.js 24+ (solo para desarrollar el frontend en local).

## Puesta en marcha

### 1. Configurar las claves de entorno

Copia `.env.example` a `.env` y cambia `MSSQL_SA_PASSWORD` y `JWT_KEY`. SQL Server exige mayúsculas, minúsculas, número y símbolo (mínimo 8 caracteres); `JWT_KEY` debe tener al menos 32 caracteres. Deja `APP_FRONTEND_URL` con la URL pública de la web (`http://localhost:8080` en local). Opcionalmente puedes definir las variables `SMTP_*` para enviar correos reales. `WEB_PORT` solo lo usa `docker-compose.demo.yml` en local (en el servidor se configura con la variable `DEMO_WEB_PORT`).

```powershell
Copy-Item .env.example .env
```

`.env` está en `.gitignore`: no se sube al repositorio.

### 2. Modo completo: los tres servicios en Docker

```powershell
docker compose up --build
```

| Servicio | URL / puerto | Qué es |
|---|---|---|
| `web` | http://localhost:8080 | React compilado y servido por nginx. Reenvía `/api` a la API. |
| `api` | http://localhost:8081/api/health | API .NET 10 (documentación en `/scalar/v1`). |
| `db` | `localhost:14330` | SQL Server 2025 (usuario `sa`, contraseña de `.env`). |

**Cómo funciona Docker aquí**: `docker compose up --build` construye las imágenes (con el código tal como está en ese momento) y arranca los tres contenedores. Si luego editas código, el contenedor no cambia hasta que vuelvas a ejecutar `docker compose up --build api web` o el comando completo. Por eso este modo se usa para **verificar que todo funciona junto** y para la demo local, no para programar.

> Para una demo con configuración tipo producción (API en `Production`, sin OpenAPI, solo nginx publicado) usa `docker compose -f docker-compose.demo.yml up -d --build`; ver [Demo y despliegue](#demo-y-despliegue) y [`docs/deploy.md`](docs/deploy.md).

### 3. Día a día: desarrollo con recarga en caliente

Se usa el mismo `docker-compose.yml`, pero solo se arranca la base de datos:

```powershell
# 1) Solo la base de datos en Docker
docker compose up -d db

# 2) Configurar una sola vez la cadena de conexión y la clave JWT local (user-secrets, fuera del repo)
#    Usa la misma contraseña que pusiste en .env. Estos comandos no se guardan en Git.
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,14330;Database=FisioMarca;User Id=sa;Password=TU_CONTRASENA;TrustServerCertificate=True;Encrypt=True" --project src/FisioMarca.Api
dotnet user-secrets set "Jwt:Key" "UNA_CLAVE_ALEATORIA_DE_AL_MENOS_32_CARACTERES" --project src/FisioMarca.Api

# 3) API en tu máquina (se recarga al guardar) → http://localhost:5080
dotnet watch --project src/FisioMarca.Api run
```

```powershell
# 4) En otra terminal: frontend (se recarga al guardar) → http://localhost:5173
cd frontend
npm install
npm run dev
```

En este modo el frontend (Vite) reenvía `/api` a `http://localhost:5080` y la API se conecta a la base de datos publicada en `localhost:14330`. Al arrancar, la API aplica las migraciones pendientes y siembra los datos iniciales (categorías, servicios, feriados 2026–2027, roles y cuentas demo) si aún no existen. Al terminar una porción se ejecuta el modo completo (`docker compose up --build`) para confirmar que todo sigue funcionando junto.

> La API también se puede arrancar con el perfil de desarrollo (`dotnet run --project src/FisioMarca.Api`), que es el que carga los user-secrets y muestra la documentación en `/scalar/v1`.

Para apagar los contenedores: `docker compose down` (los datos de la base se conservan en el volumen; para borrarlos también, `docker compose down -v`).

## Tests

```powershell
dotnet test FisioMarca.sln
```

Con Docker en marcha, los tests de integración levantan automáticamente un contenedor SQL Server 2025 (Testcontainers) y lo eliminan al terminar. No hacen falta credenciales ni base de datos previa.

- `ArchitectureTests`: comprueba que las capas internas no referencian a las externas.
- `CatalogServiceTests` (unitarios): normalización de filtros y mapeo a DTOs con un repositorio falso.
- `AccountRulesTests` (unitarios): política de contraseña, normalización de email y validación de nombre y teléfono.
- `AccountServiceTests` (unitarios): registro, login, rotación/expiración de refresh tokens, logout, perfil, cambio de contraseña y recuperación, con dobles en memoria.
- `BookingRulesTests` (unitarios): franjas de 30 min, bloques mañana/tarde, duración total, feriados, ventana de 24 h y zona horaria de Lima.
- `AppointmentServiceTests` (unitarios): disponibilidad, reserva simple y múltiple atómica, límite de 3 servicios, conflictos, cancelación, reprogramación con precio vigente, propiedad, estados finales y marcado como atendida, con repositorio y `TimeProvider` falsos.
- `CatalogEndpointsTests` (integración): HTTP → controlador → caso de uso → EF Core → SQL Server; cubren listado, búsqueda, filtros combinados, comodines literales, categorías/servicios inactivos y salud de la API.
- `AccountEndpointsTests` (integración): registro y duplicados, login con cuentas demo, rate limiting, refresh/logout, verificación de rol (`403` en admin), perfil, cambio de contraseña y recuperación con token válido, reutilizado y vencido.
- `AppointmentEndpointsTests` (integración): disponibilidad y motivos de cierre, reserva simple/múltiple, límite de 3 servicios, rechazos por fecha/feriado, concurrencia real, cancelación, reprogramación, cita ajena y permisos de admin.
- `DashboardServiceTests` (unitarios): ingresos solo de citas atendidas, tasa de cancelación, agrupación por día en Lima, calendario independiente del rango, próximas 24 horas y validación de parámetros.
- `AdminCatalogServiceTests` (unitarios): alta/edición de servicios, normalización de campos y validaciones (nombre, precio, categoría).
- `AdminAppointmentServiceTests` (unitarios): rango por defecto del mes en Lima, filtros, permisos de acción, paginación con ajuste de página y validación de `pageSize`, exportación sin paginar y resumen/formato de exportación.
- `DashboardEndpointsTests` (integración): permisos (`401`/`403`/`200`), indicadores y revenue del rango, top de servicios, calendario, próximas 24 horas con datos del cliente y rangos inválidos.
- `AdminPanelEndpointsTests` (integración): CRUD de servicios y su efecto en el catálogo público, validaciones, filtros y paginación de reservas, paginación de clientes, exportaciones PDF/Excel que incluyen todas las filas filtradas, permisos y métricas de clientes.
- `PaymentServiceTests` (unitarios): creación de la orden con retención de 15 min, expiración de retenciones y liberación de franjas, pago aprobado/rechazado/pendiente, reembolso total y parcial, política de cancelación (≥ 24 h con devolución, < 24 h sin devolución, admin siempre reembolsa), reprogramación pagada vs. no pagada, webhook firmado y cálculo de **Cobrado**.
- `MercadoPagoWebhookVerifierTests` (unitarios): firma `x-signature` válida/inválida, `data.id` en minúsculas, encabezados ausentes y formato del manifiesto.
- `MercadoPagoPaymentGatewayTests` (unitarios): lectura de la orden de Mercado Pago (cobro `processed`/`accredited`, intento rechazado en `waiting_retry` sin guardar el pago fallido, reembolsos procesados ignorando los rechazados) y extracción del id real del reembolso.
- `PaymentEndpointsTests` (integración): endpoints de estado y simulación (solo Fake y solo dueño/admin), webhook público, estados de pago en citas del cliente y del panel, y `collected` en dashboard y exportaciones.

En total son **197 tests** (140 unitarios y 57 de integración; la mayoría de integración se ejecutan contra SQL Server 2025 real).

Para el frontend:

```powershell
cd frontend
npm run build   # comprueba TypeScript y genera dist/
npm run lint    # oxlint
```

Tests E2E (Playwright) contra la pila ya levantada en `http://localhost:8080` (o la URL de
`E2E_BASE_URL`):

```powershell
cd frontend
npm ci
npx playwright install chromium   # solo la primera vez
npm run test:e2e
# reporte HTML: npm run test:e2e:report
```

La suite tiene **8 tests**: 6 en Chromium de escritorio y 2 en móvil (390 × 844). Cubre la web
pública, el flujo completo de reserva con pago `Fake` simulado, cancelación con reembolso parcial y
reprogramación conservando el importe pagado, el panel de administración (dashboard con Cobrado,
tema oscuro, reservas con paginación real, estado de pago, servicios, clientes, reportes y
configuración) y la experiencia móvil. Los tests comparten la misma base, por lo que se ejecutan
en serie (`workers: 1`) y crean datos únicos con marcas de tiempo; no se ejecutan contra una demo
que deba quedar limpia sin hacer un reset después.

En CI (`.github/workflows/ci.yml`) se ejecutan `backend`, `frontend`, `e2e` y, solo en `main`,
`publish` (imágenes a GHCR). La auditoría de accesibilidad se hizo con `axe-core` (0 violaciones
en web pública y panel, temas claro y oscuro).

## Documentación

- [`AGENTS.md`](AGENTS.md) — guía de trabajo para agentes de IA y personas: arquitectura, convenciones, seguridad y definición de terminado.
- [`docs/funcional/01-analisis-as-is.md`](docs/funcional/01-analisis-as-is.md) — análisis funcional del monolito original.
- [`docs/funcional/02-preguntas-para-tobe.md`](docs/funcional/02-preguntas-para-tobe.md) — cuestionario que originó las decisiones de esta versión.
- [`docs/funcional/03-especificacion-tobe.md`](docs/funcional/03-especificacion-tobe.md) — especificación funcional acordada: reglas, requisitos y criterios de aceptación.
- [`docs/design.md`](docs/design.md) — guía de diseño: tokens, tipografía, componentes, movimiento, accesibilidad y carga diferida.
- [`docs/deploy.md`](docs/deploy.md) — guía de despliegue: CI/CD, GHCR, secretos, servidor, HTTPS con Caddy, reset de base y verificación.
- [`docs/caso-de-estudio.md`](docs/caso-de-estudio.md) — caso de estudio: problema, decisiones de arquitectura, calidad, entrega y aprendizajes.
- [`frontend/README.md`](frontend/README.md) — scripts, estructura y rutas del frontend React.

## Roadmap (porciones verticales)

- [x] **Fase 0** — guía de trabajo, esqueleto de la solución, Docker Compose con los tres servicios.
- [x] **Análisis funcional** — AS-IS documentado y especificación TO-BE acordada.
- [x] **Porción 1** — sitio público, catálogo con búsqueda/filtros, API REST, datos semilla y tests.
- [x] **Porción 2** — cuentas y seguridad (Identity + JWT + roles + recuperación de contraseña + perfil).
- [x] **Porción 3** — reservas del cliente (carrito, disponibilidad, crear, cancelar y reprogramar).
- [x] **Porción 4** — panel de administración con layout propio (sidebar): dashboard con indicadores e Ingresos (S/) y gráficas Chart.js, calendario, próximas 24 horas, gestión de servicios, gestión de reservas y exportaciones PDF/Excel.
- [x] **Porción 5 (cierre)** — code splitting, 8 tests E2E con Playwright, CI en GitHub Actions, publicación en GHCR, compose de demo tipo producción con despliegue por SSH, reset de base limpia, README, guía de despliegue y caso de estudio.
- [x] **Porción 6** — pagos en línea obligatorios con Mercado Pago Checkout Pro (API de Orders): retención de 15 min, vencimiento automático, reembolsos totales/parciales, webhook firmado, proveedor `Fake` para tests/demo, pantalla de resultado `/pago/{referencia}`, estado de pago en cliente y panel, y métrica **Cobrado (S/)** en dashboard, reportes y exportaciones.
