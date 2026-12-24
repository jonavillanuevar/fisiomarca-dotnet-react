# FisioMarca v2

Aplicación de gestión para una clínica de fisioterapia (Lima, Perú): catálogo de servicios, cuentas de clientes, reserva de citas y panel de administración con indicadores.

> **Estado actual: Fase 0** — esqueleto del proyecto (API + SPA + SQL Server en Docker). Las funcionalidades se construyen por porciones verticales; ver el [roadmap](#roadmap).

## La historia del repositorio

| Rama | Versión | Qué contiene |
|---|---|---|
| `main` (etiqueta `v1-monolito-mvc`) | v1 | Monolito ASP.NET Core MVC + MySQL. Se conserva como referencia y como el "antes". |
| `v2/api-react` | v2 | API REST .NET 10 + SPA React, Clean Architecture, SQL Server 2025, Identity + JWT, tests y Docker. |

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

## Requisitos

- Docker Desktop (para la base de datos y el modo completo).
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
| `api` | http://localhost:8081/api/health | API .NET 10. |
| `db` | `localhost:14330` | SQL Server 2025 (usuario `sa`, contraseña de `.env`). |

**Cómo funciona Docker aquí**: `docker compose up --build` construye las imágenes (con el código tal como está en ese momento) y arranca los tres contenedores. Si luego editas código, el contenedor no cambia hasta que vuelvas a ejecutar `docker compose up --build api web` o el comando completo. Por eso este modo se usa para **verificar que todo funciona junto** y para la demo, no para programar.

### 3. Día a día: desarrollo con recarga en caliente

Se usa el mismo `docker-compose.yml`, pero solo se arranca la base de datos:

```powershell
# 1) Solo la base de datos en Docker
docker compose up -d db

# 2) API en tu máquina (se recarga al guardar) → http://localhost:5080
dotnet watch --project src/FisioMarca.Api run
```

```powershell
# 3) En otra terminal: frontend (se recarga al guardar) → http://localhost:5173
cd frontend
npm install
npm run dev
```

En este modo el frontend (Vite) reenvía `/api` a `http://localhost:5080` y la API se conecta a la base de datos publicada en `localhost:14330`. Al terminar una porción se ejecuta el modo completo (`docker compose up --build`) para confirmar que todo sigue funcionando junto.

Para apagar los contenedores: `docker compose down` (los datos de la base se conservan en el volumen; para borrarlos también, `docker compose down -v`).

## Tests

```powershell
dotnet test FisioMarca.sln
```

- `ArchitectureTests`: comprueba que las capas internas no referencian a las externas.

## Documentación

- [`AGENTS.md`](AGENTS.md) — guía de trabajo para agentes de IA y personas: arquitectura, convenciones, seguridad y definición de terminado.
- [`docs/funcional/01-analisis-as-is.md`](docs/funcional/01-analisis-as-is.md) — borrador del análisis funcional de la v1.
- [`docs/funcional/02-preguntas-para-tobe.md`](docs/funcional/02-preguntas-para-tobe.md) — decisiones necesarias para definir el alcance de la v2.

## Roadmap (porciones verticales)

- [x] **Fase 0** — rama v2, guía de trabajo, esqueleto de la solución, Docker Compose con los tres servicios.
- [ ] **Análisis funcional** — validar AS-IS y responder el cuestionario TO-BE.
- [ ] **Porción 1** — catálogo público (servicios y filtros) con datos semilla.
- [ ] **Porción 2** — cuentas y seguridad (Identity + JWT + roles).
- [ ] **Porción 3** — reservas del cliente (disponibilidad, crear, cancelar y reprogramar).
- [ ] **Porción 4** — panel de administración (servicios, reservas, KPIs, calendario, PDF).
- [ ] **Cierre** — CI, demo desplegada, caso de estudio y merge a `main`.
