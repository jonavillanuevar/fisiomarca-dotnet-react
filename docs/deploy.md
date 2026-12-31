# Despliegue de la demo — FisioMarca

Esta guía explica cómo funciona la integración continua, cómo se publican las imágenes y cómo se
despliega la demo en un servidor propio con Docker Compose. El objetivo es tener una URL pública
con la base de datos limpia (solo datos semilla) y actualizada en cada push a `main`.

> ¿Buscas publicar gratis sin servidor propio ni Docker? Usa el plan gratuito de MonsterASP:
> [`deploy-monsterasp.md`](deploy-monsterasp.md). En ese modo la propia API sirve la web React
> desde `wwwroot` al publicar desde Visual Studio.

```
push a main / pull request
        │
        ▼
┌──────────────────────────── CI (GitHub Actions) ───────────────────────────┐
│ backend   .NET 10 · 197 tests (integración con SQL Server vía Testcontainers) │
│ frontend  oxlint + build de Vite                                            │
│ e2e       docker compose up + Playwright (8 tests: escritorio y móvil)      │
│ publish   solo push a main: imágenes api y web → GHCR (latest + sha-<commit>)│
└─────────────────────────────────────────────────────────────────────────────┘
        │ workflow_run (conclusión: success, push a main)
        ▼
Desplegar demo (SSH)
        │  copia docker-compose.demo.yml, escribe .env, docker login GHCR,
        │  docker compose pull (tag sha-<commit>) + up -d, health check
        ▼
Servidor: nginx (web) :80 ──/api──▶ api (Production, red interna) ──▶ db (red interna)
```

## 1. Piezas del repositorio

| Archivo | Para qué sirve |
|---|---|
| `.github/workflows/ci.yml` | CI (backend, frontend, E2E) y publicación de imágenes en GHCR si todo pasa en `main`. |
| `.github/workflows/deploy-demo.yml` | Despliegue automático tras un CI verde en `main` o manual (`workflow_dispatch`). Si faltan secretos, termina en verde con un aviso. |
| `docker-compose.demo.yml` | Pila de demo tipo producción: API en `Production`, sin OpenAPI, solo `web` publica puerto; `db` y `api` quedan en la red interna. |
| `scripts/reset-demo.ps1` / `scripts/reset-demo.sh` | Borran contenedores y volumen de la base y vuelven a levantar la pila con una base limpia (solo semilla). |
| `frontend/nginx.conf` | Proxy `/api`, cabeceras de seguridad y CSP, caché de assets con hash, gzip y `X-Forwarded-Proto` para HTTPS tras proxy. |

## 2. Requisitos del servidor

- Un VPS Linux (Ubuntu 22.04/24.04 o similar) con Docker Engine y el plugin `docker compose` v2.
- Un usuario SSH con permisos para ejecutar `docker` (por ejemplo, miembro del grupo `docker`).
- Acceso SSH por clave pública/privada (sin contraseña interactiva).
- Puertos abiertos en el firewall: `22` (SSH) y `80` (y `443` si se pone TLS delante).
- Opcional: un dominio o subdominio apuntando a la IP del servidor.

Instalación rápida de Docker en Ubuntu (revisa siempre la documentación oficial de Docker):

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"   # vuelve a iniciar sesión SSH después
docker compose version
```

## 3. Secretos y variables de GitHub

Configúralos en **Settings → Secrets and variables → Actions** del repositorio.

### Secretos obligatorios

| Secreto | Contenido |
|---|---|
| `DEMO_HOST` | IP o dominio del servidor (solo el host, sin `https://`). |
| `DEMO_USER` | Usuario SSH con permisos de Docker. |
| `DEMO_SSH_KEY` | Clave privada SSH completa (formato OpenSSH o PEM, sin passphrase). |
| `MSSQL_SA_PASSWORD` | Contraseña de `sa` para SQL Server: mayúsculas, minúsculas, número y símbolo (mín. 8). |
| `JWT_KEY` | Clave de firma de JWT, mínimo 32 caracteres aleatorios. |
| `APP_FRONTEND_URL` | URL pública exacta de la web, sin barra final: `https://demo.tudominio.com` o `http://IP` (con `:puerto` si no es 80). Se usa para CORS, enlaces de recuperación y el health check final. |

### Secretos opcionales (correo real)

`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`.
Si no defines `SMTP_HOST`, el correo de recuperación se escribe en el log del contenedor `api`
(no se envía). Para una demo pública sin SMTP es aceptable; para un entorno real, configura SMTP.

### Secretos y variables opcionales (pagos)

Sin configurar nada, la pila de demo usa el proveedor simulado **Fake** (sin internet ni dinero
real): sirve para que cualquiera pruebe la reserva, la retención de 15 minutos y la simulación de
pago aprobado/rechazado. Para cobrar de verdad con **Mercado Pago** (Checkout Pro, API de Orders):

| Nombre | Tipo | Uso |
|---|---|---|
| `PAYMENTS_PROVIDER` | Variable | `MercadoPago` para usar Mercado Pago; vacío o `Fake` en la demo local. |
| `PAYMENTS_ALLOW_FAKE_IN_PRODUCTION` | Variable | `false` en un entorno real (el proveedor Fake está prohibido en `Production` salvo que se ponga `true` explícitamente para una demo local). |
| `MERCADOPAGO_ACCESS_TOKEN` | Secreto | Access Token de la aplicación de Mercado Pago. En pruebas se copia del entorno **Prueba** del panel; desde la API de Orders también empieza con `APP_USR-` (igual que producción), así que lo que distingue la prueba es el entorno, no el prefijo. |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secreto | **Firma secreta** de la configuración de webhooks del entorno **Prueba** (evento **Order (Mercado Pago)**). La Public Key no se usa en esta integración. |

En el panel de Mercado Pago (entorno **Prueba** → **Configuración de Webhooks**), el webhook debe
apuntar a `APP_FRONTEND_URL/api/payments/webhook` con el evento **Order (Mercado Pago)**. El flujo
completo es: la web crea la reserva y redirige al checkout;
Mercado Pago notifica al webhook, la API valida `x-signature` y confirma el estado real con
`GET /v1/orders/{id}`. Nunca pongas credenciales reales en una demo pública con cuentas demo.

### Variables opcionales

| Variable | Por defecto | Uso |
|---|---|---|
| `DEMO_PATH` | `/opt/fisiomarca` | Carpeta del servidor donde se copia `docker-compose.demo.yml` y se escribe `.env`. |
| `DEMO_WEB_PORT` | `80` | Puerto del host mapeado al puerto 80 de nginx. |
| `DEMO_WEB_BIND` | `0.0.0.0` | Interfaz de escucha. Usa `127.0.0.1` si pones Caddy/Traefik delante. |

Con `gh` CLI (opcional; también se puede hacer desde la web de GitHub):

```bash
gh secret set DEMO_HOST --body "203.0.113.10"
gh secret set DEMO_USER --body "deploy"
gh secret set DEMO_SSH_KEY < ~/.ssh/fisiomarca_demo
gh secret set MSSQL_SA_PASSWORD
gh secret set JWT_KEY
gh secret set APP_FRONTEND_URL --body "https://demo.tudominio.com"
gh variable set DEMO_PATH --body "/opt/fisiomarca"
```

### Generar la clave SSH de despliegue

```powershell
ssh-keygen -t ed25519 -C "fisiomarca-demo" -f "$HOME\.ssh\fisiomarca_demo" -N '""'
# Copia la clave pública al servidor:
Get-Content "$HOME\.ssh\fisiomarca_demo.pub" | ssh usuario@IP "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
# El contenido de la clave privada va en el secreto DEMO_SSH_KEY:
Get-Content "$HOME\.ssh\fisiomarca_demo" -Raw
```

## 4. Cómo se publican las imágenes (GHCR)

- El job `publish` de `ci.yml` solo se ejecuta si `backend`, `frontend` y `e2e` pasan, y solo en
  push a `main` (o `workflow_dispatch` sobre `main`).
- Publica dos imágenes en GitHub Container Registry:
  - `ghcr.io/<owner>/fisiomarca-api:latest` y `:sha-<commit>`
  - `ghcr.io/<owner>/fisiomarca-web:latest` y `:sha-<commit>`
- El workflow de despliegue descarga el tag `sha-<commit>` (no `latest`), así cada despliegue
  usa exactamente las imágenes construidas y probadas para ese commit.
- El propio workflow hace `docker login ghcr.io` en el servidor con un `GITHUB_TOKEN` efímero,
  por lo que funciona aunque los paquetes de GHCR sean privados. Si prefieres descargar imágenes
  manualmente desde el servidor, puedes hacer públicos ambos paquetes en
  **GitHub → tu perfil → Packages → fisiomarca-api / fisiomarca-web → Package settings** o
  ejecutar `docker login ghcr.io` una vez en el servidor.

## 5. Primer despliegue

1. Configura los secretos y variables de la sección 3.
2. Sube un commit a `main` (o ejecuta **Actions → CI → Run workflow** sobre `main`).
3. Espera a que `CI` termine en verde: el job `publish` habrá publicado las imágenes.
4. El workflow **Desplegar demo** se dispara solo al completar `CI` en `main`. También puedes
   lanzarlo a mano en **Actions → Desplegar demo → Run workflow** (rama `main`).
5. El workflow verifica `APP_FRONTEND_URL/api/health` al final. Si quieres comprobarlo tú:

```bash
curl -fsS https://demo.tudominio.com/api/health
```

Si faltan secretos, el job de despliegue no falla: muestra un aviso en el resumen con los nombres
que faltan y no toca el servidor. Cuando los configures, vuelve a lanzar **Desplegar demo**.

### Qué hace el workflow en el servidor

1. `mkdir -p $DEMO_PATH` y `scp docker-compose.demo.yml` al servidor.
2. Escribe `$DEMO_PATH/.env` (permisos `600`) con contraseña de SQL Server, clave JWT, URL pública,
   puerto/interfaz y SMTP opcional. El `.env` nunca viaja en la imagen ni en el repositorio.
3. `docker login ghcr.io` con el token efímero del job.
4. `docker compose -f docker-compose.demo.yml pull` con `API_IMAGE` y `WEB_IMAGE` fijados al tag
   `sha-<commit>` y luego `up -d --remove-orphans`.
5. `docker image prune -f` para no acumular imágenes antiguas.
6. Comprueba la salud pública en `APP_FRONTEND_URL/api/health`.

La primera vez, la API aplica migraciones y siembra la base vacía: categorías, 14 servicios, feriados,
roles, cuentas demo, 14 clientes ficticios y citas de ejemplo. En despliegues posteriores se
conservan los datos del volumen.

## 6. HTTPS con Caddy (recomendado)

El contenedor `web` habla HTTP. Para servir por HTTPS, coloca un proxy con TLS delante en el mismo
servidor. Ejemplo con [Caddy](https://caddyserver.com/) (obtiene y renueva el certificado solo):

```caddyfile
demo.tudominio.com {
    reverse_proxy 127.0.0.1:8080
}
```

Configura en GitHub:

- Variable `DEMO_WEB_BIND` = `127.0.0.1` (nginx deja de escuchar en la interfaz pública).
- Variable `DEMO_WEB_PORT` = `8080`.
- Secreto `APP_FRONTEND_URL` = `https://demo.tudominio.com`.

Abre solo `22`, `80` y `443` en el firewall. Caddy envía `X-Forwarded-Proto: https`; nginx lo
conserva (`map` en `frontend/nginx.conf`) y la API lo procesa porque los contenedores llevan
`ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`. Gracias a eso la cookie de refresh se emite con
`Secure` cuando el acceso es HTTPS. La API y la base de datos no publican puertos: solo son
accesibles desde la red interna de Docker.

## 7. Probar la demo en local (sin servidor)

Con Docker en marcha y un `.env` en la raíz (copia `.env.example`):

```powershell
# .env: MSSQL_SA_PASSWORD, JWT_KEY, APP_FRONTEND_URL=http://localhost:8080, WEB_PORT=8080
docker compose -f docker-compose.demo.yml up -d --build
# Web: http://localhost:8080 (API en Production, sin puertos públicos de api/db)
```

En Linux/macOS:

```bash
docker compose -f docker-compose.demo.yml up -d --build
```

La primera build usa el código local y etiqueta las imágenes como
`ghcr.io/jonavillanuevar/fisiomarca-api:latest` y `-web:latest`. Para usar las imágenes publicadas:
`docker compose -f docker-compose.demo.yml pull` y luego `up -d`.

### Pagos con Mercado Pago en pruebas (sandbox)

El flujo completo con Mercado Pago se valida en local con **credenciales de prueba** y un túnel
público temporal para que Mercado Pago pueda llamar al webhook (no se expone ningún servidor).

1. En el panel de Mercado Pago, elige la aplicación **FisioMarca** y el entorno **Prueba** (arriba
   a la izquierda). Copia el **Access Token** de esa pestaña (empieza con `APP_USR-`; no lo
   confundas con el de producción, que también empieza igual) y escríbelo solo en `.env` (nunca en
   el chat, en capturas ni en el repositorio). La Public Key no se necesita.
2. Levanta un túnel público hacia la web local (nginx reenvía `/api` a la API):

   ```powershell
   cloudflared tunnel --url http://localhost:8080   # o: ngrok http 8080
   ```

   Copia la URL HTTPS que te da el túnel (por ejemplo `https://algo.trycloudflare.com`). Si un
   túnel gratuito no resuelve o se cae, abre otro y repite los pasos 3 y 4.
3. Edita `.env` y recrea la pila para que la API use esa URL y Mercado Pago:

   ```dotenv
   APP_FRONTEND_URL=https://algo.trycloudflare.com
   PAYMENTS_PROVIDER=MercadoPago
   PAYMENTS_ALLOW_FAKE_IN_PRODUCTION=false
   MERCADOPAGO_ACCESS_TOKEN=APP_USR-...
   MERCADOPAGO_WEBHOOK_SECRET=...
   ```

   ```powershell
   docker compose -f docker-compose.yml up -d --force-recreate api web
   ```
4. En el panel de Mercado Pago (entorno **Prueba** → **Configuración de Webhooks** → **Configurar**),
   pon como **URL de prueba** `https://algo.trycloudflare.com/api/payments/webhook`, marca el
   evento **Order (Mercado Pago)** y pulsa **Guardar**. Luego revela y copia la **Firma secreta**
   en `MERCADOPAGO_WEBHOOK_SECRET` y recrea la API
   (`docker compose -f docker-compose.yml up -d --force-recreate api`). La API de Orders no usa
   `notification_url` dentro de la orden. La API valida `x-signature`, consulta
   `GET /v1/orders/{id}` y actualiza la orden; responde `200`/`201` en menos de 22 s.
5. En la web, crea un cliente con correo terminado en **`@testuser.com`** (por ejemplo
   `cliente.pago@testuser.com`): el sandbox de Mercado Pago solo acepta compradores de prueba con
   ese dominio. Inicia sesión en una ventana privada, reserva y paga en el checkout con una
   **tarjeta nueva** y las **tarjetas de prueba** que muestra el panel (titular `APRO` aprueba,
   `OTHE` rechaza, `CONT` deja pendiente; documento `123456789`, vencimiento `11/30`, CVV `123`).
   Evita iniciar sesión en Mercado Pago con una cuenta compradora distinta al correo del cliente;
   si el botón **Pagar** sigue deshabilitado, prueba en una ventana incógnito sin sesión de
   Mercado Pago.
6. Comprueba los casos:
   - **Aprobado** (`APRO`): vuelve a `/pago/{referencia}`, las citas pasan a `Programada` y el
     dashboard suma el importe en **Cobrado (S/)**.
   - **Intento rechazado** (`OTHE`): Mercado Pago muestra “Tu tarjeta rechazó el pago” y deja la
     orden en `action_required` (`waiting_retry`) para reintentar con otra tarjeta desde el mismo
     checkout (“Pagar con otro medio”) mientras siga vigente la retención. En FisioMarca la orden
     sigue `Pendiente` con ese detalle y el botón “Pagar ahora con Mercado Pago” permite reintentar;
     si no se aprueba en 15 minutos, vence y libera la franja sin cobro.
   - **Pendiente** (`CONT`): la orden sigue `Pendiente`; el webhook (o la consulta periódica) la
     confirma cuando Mercado Pago la procesa. Si no se aprueba en 15 minutos, la retención vence y
     la franja se libera; un pago aprobado tardío se reembolsa automáticamente.
   - **Cancelación del cliente con ≥ 24 h**: reembolso automático del importe de la cita (total o
     parcial); revisa el estado en `/pago/{referencia}` y en el panel de Mercado Pago. Con < 24 h no
     hay devolución. **Cancelación del admin**: siempre reembolsa.
   - **Reprogramación de una cita pagada**: conserva servicio e importe pagado y solo cambia fecha y
     hora.
7. Al terminar, vuelve a `.env` (`APP_FRONTEND_URL=http://localhost:8080`,
   `PAYMENTS_PROVIDER=Fake`, sin credenciales) y recrea la pila:
   `docker compose -f docker-compose.yml up -d --force-recreate api web`. Las órdenes del proveedor
   `Fake` viven en memoria: tras reiniciar la API, las reservas pendientes antiguas ya no se pueden
   simular (puedes cancelarlas desde **Mis reservas** y crear una nueva); las citas semilla
   (`Demo`) no se ven afectadas.

## 8. Base de datos limpia para la demo

Los tests E2E crean un cliente, un servicio inactivo y citas; si ejecutas Playwright contra una
demo, su base deja de estar limpia. Para volver al estado de solo semilla:

```powershell
# Demo local (docker-compose.demo.yml)
./scripts/reset-demo.ps1 -Entorno demo -Forzar

# Pila de desarrollo (docker-compose.yml, web en http://localhost:8080)
./scripts/reset-demo.ps1 -Entorno dev -Forzar
```

```bash
# En el servidor (Linux)
./scripts/reset-demo.sh --yes
```

Equivalente manual:

```bash
docker compose -f docker-compose.demo.yml down -v --remove-orphans
docker compose -f docker-compose.demo.yml up -d
```

`down -v` borra el volumen `fisiomarca-demo_fisiomarca-demo-db-data`; al arrancar, la API vuelve a
crear la base, aplicar migraciones y sembrar solo los datos de ejemplo. En la demo pública, tras
un uso intensivo, puedes lanzar el mismo reset desde el servidor o redesplegar.

## 9. Ejecutar Playwright contra la demo

```powershell
cd frontend
$env:E2E_BASE_URL = "https://demo.tudominio.com"
npm run test:e2e
```

Los tests usan `E2E_BASE_URL` como URL base (por defecto `http://localhost:8080`). Ten en cuenta que
la suite crea datos: si quieres que la demo quede solo con la semilla, ejecuta el reset después.

## 10. CI en local (replicar lo que hace GitHub Actions)

```powershell
# Backend (Docker en marcha para Testcontainers)
dotnet test FisioMarca.sln

# Frontend
cd frontend
npm ci
npm run lint
npm run build

# E2E contra la pila local (después de: docker compose up -d --build)
npm ci
npx playwright install chromium
npm run test:e2e
```

El job `e2e` de CI usa credenciales efímeras propias (`MSSQL_SA_PASSWORD`, `JWT_KEY`,
`APP_FRONTEND_URL`) definidas en el YAML; no necesitas configurar secretos para que el CI pase.

## 11. Verificación posterior al despliegue

- `GET APP_FRONTEND_URL/api/health` → `200` con estado saludable.
- `GET APP_FRONTEND_URL/` → cabeceras `Content-Security-Policy`, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.
- Portada, catálogo (`/servicios`), login (`admin@demo.com` / `Admin1234`), panel (`/admin`) y
  reserva con la cuenta cliente (`cliente@demo.com` / `Cliente1234`).
- En el panel: Clientes muestra 15 registros (14 ficticios + cliente demo) repartidos en 2 páginas;
  Servicios muestra 14 servicios en 2 páginas; Reservas tiene varias páginas con el rango ampliado.
- `GET APP_FRONTEND_URL/scalar/v1` devuelve la SPA (no la documentación): en `Production` la API
  no expone OpenAPI/Scalar y además no publica puerto al host.
- Logs sin errores: `docker compose -f docker-compose.demo.yml logs --tail=100`.

## 12. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| El workflow avisa “Faltan secretos: …” | No están todos los secretos obligatorios. | Configúralos y vuelve a lanzar **Desplegar demo**. |
| `docker compose pull` falla con `unauthorized` | El login en GHCR no se hizo o el paquete es privado y se descarga fuera del workflow. | Ejecuta el despliegue desde Actions (hace login) o haz públicos los paquetes / `docker login ghcr.io` en el servidor. |
| El health check final falla | `APP_FRONTEND_URL` no coincide con la URL real, DNS/firewall, o el proxy TLS no llega a nginx. | Revisa DNS, puertos `80/443`, `DEMO_WEB_PORT`/`DEMO_WEB_BIND` y los logs del servidor. |
| Errores de CORS o enlaces de recuperación con URL incorrecta | `APP_FRONTEND_URL` no coincide exactamente con el origen público. | Corrige el secreto (sin barra final) y vuelve a desplegar. |
| El login no mantiene la sesión tras recargar en HTTPS | El proxy externo no envía `X-Forwarded-Proto: https` o la API no confía en el proxy. | Usa Caddy/Traefik con forwarded headers; el compose ya define `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`. |
| No llegan correos de recuperación | `SMTP_HOST` vacío: el enlace se escribe en el log. | Configura los secretos `SMTP_*` y redespliega. |
| `web` no arranca: puerto ocupado | Otro servicio usa el puerto 80. | Cambia `DEMO_WEB_PORT` (y `APP_FRONTEND_URL` en consecuencia) o usa Caddy en 443 con `DEMO_WEB_PORT=8080`. |

## 13. Notas de seguridad

- Las cuentas demo (`admin@demo.com` / `Admin1234`, `cliente@demo.com` / `Cliente1234`) son
  públicas por diseño para que cualquiera pruebe la demo. No reutilices esas contraseñas ni datos
  reales en un entorno productivo.
- No subas `.env` al repositorio; los secretos viven en GitHub Actions y en el `.env` del servidor
  con permisos `600`.
- Rota `JWT_KEY` y `MSSQL_SA_PASSWORD` si sospechas que se filtraron; al cambiar la contraseña de
  SQL Server en un entorno con volumen existente, borra el volumen (`down -v`) o cambia la clave
  dentro de SQL Server antes de redesplegar.
- Para un entorno real: configura SMTP, TLS, backups de la base, credenciales no demo, limita el
  acceso al servidor y usa `PAYMENTS_PROVIDER=MercadoPago` con `PAYMENTS_ALLOW_FAKE_IN_PRODUCTION=false`
  y las credenciales reales de Mercado Pago (el proveedor `Fake` está prohibido en `Production` salvo
  habilitación explícita para una demo local).
