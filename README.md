# FisioMarca

Aplicación de gestión para una clínica de fisioterapia (Lima, Perú): catálogo de servicios, cuentas de clientes, reserva de citas y panel de administración con indicadores.

> **Estado actual: Porción 1 completada** — sitio público (Inicio, Servicios y Nosotros) y catálogo con API REST, SQL Server y datos semilla. Las funcionalidades se construyen por porciones verticales; ver el [roadmap](#roadmap).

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
| Panel | Indicadores y exportación a PDF | Indicadores + **Ingresos (S/)**, calendario, PDF y Excel |
| Calidad | Sin tests ni CI | Tests unitarios, de integración (SQL Server real con Testcontainers) y de arquitectura |
| Ejecución | Local | Docker Compose (`db`, `api`, `web`) |

## Arquitectura

Clean Architecture en cinco proyectos. Las dependencias apuntan hacia dentro: `Api → Application → Domain`, e `Infrastructure` implementa las interfaces que define `Application`.

| Proyecto | Responsabilidad |
|---|---|
| `src/FisioMarca.Domain` | Entidades, enums y reglas de negocio puras. |
| `src/FisioMarca.Application` | Casos de uso, DTOs e interfaces (puertos). |
| `src/FisioMarca.Infrastructure` | EF Core + SQL Server, Identity, JWT, PDF, seed. |
| `src/FisioMarca.Api` | Controladores, validación de entrada, DI y Swagger. |
| `tests/FisioMarca.Tests` | Tests unitarios, de integración y de arquitectura. |
| `frontend/` | SPA React + Vite + TypeScript. |

```
Navegador
   │  http://localhost:8080
   ▼
web (nginx + React)  ──/api──▶  api (.NET 10)  ──▶  db (SQL Server 2025)
```

## Qué incluye la porción 1

- **Web pública (React)**: Inicio, Servicios (búsqueda por texto, filtro por categoría y precio máximo, filtros reflejados en la URL) y Nosotros, con diseño responsive, animaciones sutiles y enlaces de WhatsApp.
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

## Requisitos

- Docker Desktop (para la base de datos, los tests de integración y el modo completo).
- .NET SDK 10 (o superior compatible con `net10.0`).
- Node.js 24+ (solo para desarrollar el frontend en local).

## Puesta en marcha

### 1. Configurar la contraseña de SQL Server

Copia `.env.example` a `.env` y cambia la contraseña. SQL Server exige mayúsculas, minúsculas, número y símbolo (mínimo 8 caracteres).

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

**Cómo funciona Docker aquí**: `docker compose up --build` construye las imágenes (con el código tal como está en ese momento) y arranca los tres contenedores. Si luego editas código, el contenedor no cambia hasta que vuelvas a ejecutar `docker compose up --build api web` o el comando completo. Por eso este modo se usa para **verificar que todo funciona junto** y para la demo, no para programar.

### 3. Día a día: desarrollo con recarga en caliente

Se usa el mismo `docker-compose.yml`, pero solo se arranca la base de datos:

```powershell
# 1) Solo la base de datos en Docker
docker compose up -d db

# 2) Configurar una sola vez la cadena de conexión local de la API (user-secrets, fuera del repo)
#    Usa la misma contraseña que pusiste en .env. Este comando no se guarda en Git.
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,14330;Database=FisioMarca;User Id=sa;Password=TU_CONTRASENA;TrustServerCertificate=True;Encrypt=True" --project src/FisioMarca.Api

# 3) API en tu máquina (se recarga al guardar) → http://localhost:5080
dotnet watch --project src/FisioMarca.Api run
```

```powershell
# 4) En otra terminal: frontend (se recarga al guardar) → http://localhost:5173
cd frontend
npm install
npm run dev
```

En este modo el frontend (Vite) reenvía `/api` a `http://localhost:5080` y la API se conecta a la base de datos publicada en `localhost:14330`. Al arrancar, la API aplica las migraciones pendientes y siembra los datos iniciales si la base está vacía. Al terminar una porción se ejecuta el modo completo (`docker compose up --build`) para confirmar que todo sigue funcionando junto.

> La API también se puede arrancar con el perfil de desarrollo (`dotnet run --project src/FisioMarca.Api`), que es el que carga los user-secrets y muestra la documentación en `/scalar/v1`.

Para apagar los contenedores: `docker compose down` (los datos de la base se conservan en el volumen; para borrarlos también, `docker compose down -v`).

## Tests

```powershell
dotnet test FisioMarca.sln
```

Con Docker en marcha, los tests de integración levantan automáticamente un contenedor SQL Server 2025 (Testcontainers) y lo eliminan al terminar. No hacen falta credenciales ni base de datos previa.

- `ArchitectureTests`: comprueba que las capas internas no referencian a las externas.
- `CatalogServiceTests` (unitarios): normalización de filtros y mapeo a DTOs con un repositorio falso.
- `CatalogEndpointsTests` (integración): HTTP → controlador → caso de uso → EF Core → SQL Server; cubren listado, búsqueda, filtros combinados, comodines literales, categorías/servicios inactivos y salud de la API.

Para el frontend:

```powershell
cd frontend
npm run build   # comprueba TypeScript y genera dist/
npm run lint    # oxlint
```

## Documentación

- [`AGENTS.md`](AGENTS.md) — guía de trabajo para agentes de IA y personas: arquitectura, convenciones, seguridad y definición de terminado.
- [`docs/funcional/01-analisis-as-is.md`](docs/funcional/01-analisis-as-is.md) — análisis funcional del monolito original.
- [`docs/funcional/02-preguntas-para-tobe.md`](docs/funcional/02-preguntas-para-tobe.md) — cuestionario que originó las decisiones de esta versión.
- [`docs/funcional/03-especificacion-tobe.md`](docs/funcional/03-especificacion-tobe.md) — especificación funcional acordada: reglas, requisitos y criterios de aceptación.
- [`docs/design.md`](docs/design.md) — guía de diseño: tokens, tipografía, componentes, movimiento y accesibilidad.

## Roadmap (porciones verticales)

- [x] **Fase 0** — guía de trabajo, esqueleto de la solución, Docker Compose con los tres servicios.
- [x] **Análisis funcional** — AS-IS documentado y especificación TO-BE acordada.
- [x] **Porción 1** — sitio público, catálogo con búsqueda/filtros, API REST, datos semilla y tests.
- [ ] **Porción 2** — cuentas y seguridad (Identity + JWT + roles + recuperación de contraseña + perfil).
- [ ] **Porción 3** — reservas del cliente (disponibilidad, crear, cancelar y reprogramar).
- [ ] **Porción 4** — panel de administración (servicios, reservas, KPIs con Ingresos, calendario, PDF y Excel).
- [ ] **Cierre** — CI, demo desplegada y caso de estudio.
