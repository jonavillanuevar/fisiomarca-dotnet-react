# AGENTS.md — Guía de trabajo para agentes de IA

Este archivo guía a cualquier agente de IA (y a personas) que trabaje en este repositorio.
Las especificaciones funcionales están en `docs/funcional/`; aquí se define **cómo** se trabaja.

## Contexto

FisioMarca es una aplicación de gestión para una clínica de fisioterapia (Lima, Perú): catálogo público de servicios, cuentas de clientes, reserva de citas y panel de administración con indicadores.

- `main` es la línea principal del proyecto: API REST + SPA con Clean Architecture. Todo el trabajo nuevo parte de aquí.
- El monolito ASP.NET Core MVC + MySQL que dio origen al proyecto vive en los primeros commits del historial (ver "Origen del proyecto" en el README). Esa parte del historial no se reescribe.

## Stack

- Backend: .NET 10 (LTS), ASP.NET Core con controladores, EF Core 10 + SQL Server 2025, ASP.NET Core Identity + JWT.
- Tests: xUnit (unitarios, integración y arquitectura) + Playwright (E2E de escritorio y móvil).
- Frontend: React 19 + Vite + TypeScript + Tailwind CSS v4 + motion + lucide-react + Chart.js + FullCalendar.
- Infra local: Docker Compose con `db` (SQL Server), `api` y `web` (nginx); `docker-compose.demo.yml` reproduce producción.
- CI/CD: GitHub Actions (`.github/workflows/ci.yml` y `deploy-demo.yml`), imágenes en GHCR y despliegue por SSH.

## Arquitectura (Clean Architecture)

Las dependencias apuntan siempre hacia dentro; nunca al revés.

| Proyecto | Responsabilidad | Puede depender de |
|---|---|---|
| `src/FisioMarca.Domain` | Entidades, enums y reglas de negocio puras | Nada |
| `src/FisioMarca.Application` | Casos de uso, DTOs e interfaces (puertos) como `ICurrentUser` | Domain |
| `src/FisioMarca.Infrastructure` | Implementaciones: EF Core/SQL Server, Identity, JWT, PDF, seed | Application, Domain |
| `src/FisioMarca.Api` | Controladores delgados, validación de entrada, DI, documentación OpenAPI (Scalar) | Application, Infrastructure |
| `tests/FisioMarca.Tests` | Tests unitarios, de integración y de arquitectura | Todos |

Reglas concretas:

- `Domain` y `Application` no referencian ASP.NET Core ni EF Core.
- Las entidades nunca salen de la API: se usan DTOs.
- El acceso a datos vive en `Infrastructure`; los casos de uso en `Application`.
- La composición (registro de servicios de DI) se hace en `Api`.
- No crear abstracciones, repositorios genéricos ni capas que no aporten.

## Comandos

Desde la raíz del repositorio salvo que se indique otra cosa:

- Compilar: `dotnet build FisioMarca.sln`
- Tests: `dotnet test FisioMarca.sln` (los de integración levantan SQL Server 2025 con Testcontainers; Docker debe estar en marcha)
- API en local (http://localhost:5080, docs en `/scalar/v1`): `dotnet run --project src/FisioMarca.Api` (requiere `ConnectionStrings:DefaultConnection` en user-secrets)
- Frontend en local (http://localhost:5173): `cd frontend`, `npm install`, `npm run dev` (proxy `/api` → `http://localhost:5080`)
- Solo base de datos en Docker (día a día): `docker compose up -d db`
- Todo en Docker: `docker compose up --build` (web en http://localhost:8080, API en http://localhost:8081)
- Tests E2E (con la pila Docker levantada; `E2E_BASE_URL` cambia la URL base): `cd frontend`, `npm run test:e2e` (`npm run test:e2e:ui`, `npm run test:e2e:report`)
- Demo tipo producción en local: `docker compose -f docker-compose.demo.yml up -d --build` (lee `MSSQL_SA_PASSWORD`, `JWT_KEY`, `APP_FRONTEND_URL` y `WEB_PORT` del entorno o `.env`)
- Base limpia (solo semilla): `./scripts/reset-demo.ps1 -Entorno demo -Forzar` o `./scripts/reset-demo.sh --yes` (`-Entorno dev` / `--dev` para la pila de desarrollo)
- Migraciones: `dotnet ef migrations add <Nombre> --project src/FisioMarca.Infrastructure --startup-project src/FisioMarca.Api`
- Validar workflows: `docker run --rm -v "${PWD}:/repo" -w /repo rhysd/actionlint:latest -color`

## Convenciones de código

- Código (clases, métodos, variables, rutas) en inglés; textos de interfaz, mensajes de error y documentación en español.
- C# con nullable activado, `async`/`await` hasta abajo, sin `.Result` ni `.Wait()`.
- Fechas en UTC (`DateTime.UtcNow`); el frontend las muestra en hora local. Dinero con `decimal`.
- DTOs y mapeo manual con métodos de extensión (sin AutoMapper).
- Código simple y legible. Si algo necesita complejidad, explicar el flujo (entrada → pasos → salida) en la descripción del cambio.
- Sin `catch` vacíos ni excepciones silenciadas.
- Comentarios solo cuando aporten contexto que el código no dice por sí solo.

## Seguridad (obligatorio)

- Autenticación con ASP.NET Core Identity (hash de contraseña integrado; nunca hashing propio) + JWT de acceso de vida corta + refresh token en cookie `HttpOnly`.
- Autorización con `[Authorize]` y roles (`Admin`, `Cliente`); prohibido hardcodear emails o ids de administradores.
- Todo caso de uso que acceda a datos de un cliente comprueba propiedad (responder `404` si no es suyo).
- Validación de entrada en todos los endpoints, CORS limitado al origen del frontend y rate limiting en login.
- Sin secretos ni contraseñas reales en el repo: todo va en `.env` o user-secrets. Datos de ejemplo ficticios.
- Documentación OpenAPI (Scalar) solo en Development. Sin stack traces en producción.

## Tests y verificación (obligatorio)

- Cada porción vertical incluye tests unitarios (reglas y casos de uso) y de integración (endpoints, auth, persistencia).
- Los criterios de aceptación de `docs/funcional/` se traducen en tests.
- `dotnet test`, `npm run lint`, `npm run build` y `npm run test:e2e` deben pasar antes de dar una tarea por terminada.
- Los tests E2E crean datos (un cliente, un servicio inactivo y citas): no asumas conteos exactos por mes; usa los helpers de `frontend/e2e/helpers.ts`. Si necesitas dejar la base limpia, ejecuta el reset al terminar.
- Tras correr E2E contra la demo local, reinicia la base con `scripts/reset-demo.*` para que quede solo con la semilla.
- Tests de arquitectura: las capas no pueden referenciar capas prohibidas.
- CI (`.github/workflows/ci.yml`): `backend`, `frontend`, `e2e` y `publish` (GHCR solo en `main`). El despliegue de la demo y los secretos que necesita están en `docs/deploy.md`.

## Definición de terminado (por porción)

1. Criterios de aceptación cubiertos y demostrables en pantalla.
2. Build sin errores y todos los tests en verde.
3. `docker compose up --build` funciona con los tres servicios y los E2E pasan en verde.
4. Documentación actualizada (docs funcionales y README si aplica).
5. Resumen breve del cambio: qué se hizo, cómo probarlo y qué decidir.
6. Antes de hacer push, revisa que no haya secretos, `.env`, reportes de Playwright ni artefactos sin ignorar en el diff.

## Límites y proceso

- Trabajar sobre `main` (o una rama corta por porción) con commits pequeños (Conventional Commits: `feat:`, `fix:`, `test:`, `chore:`, `docs:`). No reescribir historial ya publicado.
- No añadir paquetes sin justificar y sin comprobar que son compatibles con .NET 10.
- OAuth con Google/Microsoft está descartado por ahora.
- Trabajar por porciones verticales: cada una atraviesa todas las capas y termina funcionando de punta a punta.
- Antes de cerrar una porción, revisar el diff contra los criterios de aceptación y ejecutar los tests.
