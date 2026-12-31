# Publicar en MonsterASP (plan gratis) — FisioMarca

Guía para poner la demo en línea en [MonsterASP](https://www.monsterasp.net/) sin Docker ni SSH.
La demo publicada de este repositorio está en **https://fisiomarca.flyasp.net**.
El plan **Free** incluye 1 sitio web **.NET 10**, 1 base de datos **SQL Server 2025** (1 GB) y un
subdominio gratuito (`*.runasp.net`, `*.tryasp.net` o `*.flyasp.net`). HTTPS con Let's Encrypt se
activa gratis pidiéndolo por ticket de soporte y conviene activar la redirección a HTTPS en el panel.

En este modo la **API publica sirve también la web React**: al publicar se compila el frontend y se
copia dentro de `wwwroot`. No hace falta Node ni nginx en el servidor.

```
Navegador ──▶ https://tu-sitio.runasp.net
                 │
                 ▼
       API .NET 10 en IIS (MonsterASP)
         ├── /api/*  ──▶ controladores REST
         ├── wwwroot ──▶ React (index.html, assets, imágenes)
         └── resto   ──▶ index.html (rutas de React Router)
                 │
                 ▼
       SQL Server 2025 (MonsterASP)
```

## 1. Qué necesitas en tu máquina

- El repositorio abierto en **Visual Studio** con la carga de trabajo de ASP.NET.
- **Node.js 24 y npm** instalados (solo se usan al publicar: Visual Studio compila React solo).
- El perfil de publicación `.publishSettings` que descargas de MonsterASP.

## 2. Crear el sitio y la base de datos en MonsterASP

1. Entra al [panel de control](https://admin.monsterasp.net/).
2. **Websites → Create website**: elige un nombre (por ejemplo `fisiomarca`), runtime **.NET 10** y
   plan **Free**. Anota la URL que te asigne (por ejemplo `https://fisiomarca.runasp.net`).
3. **Databases → Create database**: tipo **SQL Server / MSSQL** (SQL Server 2025), plan Free.
   Abre la base y copia la **cadena de conexión local** (la que dice que uses cuando la aplicación
   corre alojada en MonsterASP; no la remota).
4. En tu sitio, abre **Deploy → Visual Studio access**, activa **WebDeploy** y pulsa
   **Download publish profile** para guardar el archivo `.publishSettings`.

## 3. Configurar las variables de entorno del sitio

En el panel, dentro de tu sitio: **Scripting → Environment variables**. Añade una por una y luego
pulsa **Restart application**.

| Nombre | Valor |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `ConnectionStrings__DefaultConnection` | La cadena de conexión **local** copiada de tu base de datos. Si no termina en `TrustServerCertificate=True;Encrypt=True`, añádelos. |
| `Jwt__Key` | Una clave larga (mínimo 32 caracteres). Genera una nueva en PowerShell con: `[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))` |
| `App__FrontendUrl` | La URL de tu sitio sin barra final, por ejemplo `https://fisiomarca.runasp.net` |
| `Payments__Provider` | `MercadoPago` (pago con Mercado Pago; en la demo publicada, con credenciales de **Prueba/sandbox**) u `Fake` (pago simulado, sin dinero real) |
| `Payments__MercadoPago__AccessToken` | Solo con `MercadoPago`: Access Token de la pestaña **Prueba** del panel (empieza con `APP_USR-`) |
| `Payments__MercadoPago__WebhookSecret` | Solo con `MercadoPago`: **Firma secreta** del webhook del entorno **Prueba** |
| `Payments__AllowFakeInProduction` | Solo si usas `Fake` en Production: `true` para permitir el pago simulado. Con `MercadoPago` déjalo en `false` o bórralo |

> Con `Payments__Provider=MercadoPago` la API **no arranca** (error 500.30) si falta el Access Token o
> la Firma secreta: pega primero las credenciales y cambia el proveedor al final. Los pasos completos
> para dejar Mercado Pago en modo prueba están en la sección 3.1.

Notas:

- En las variables de entorno los dos puntos de la configuración se escriben como doble guion bajo
  (`ConnectionStrings__DefaultConnection` equivale a `ConnectionStrings:DefaultConnection`).
- No hace falta configurar SMTP: si `Smtp__Host` queda vacío, el correo de recuperación se escribe en
  el log del sitio (no se envía). Para correos reales, añade `Smtp__Host`, `Smtp__Port`, `Smtp__User`,
  `Smtp__Password`, `Smtp__FromEmail` y `Smtp__FromName`.
- Los valores son secretos: no los compartas ni los subas al repositorio. En el panel aparecen
  enmascarados.

### 3.1 Pagos con Mercado Pago en modo prueba (sandbox)

La demo publicada usa la **API de Orders** de Mercado Pago con credenciales de la pestaña **Prueba**
del panel: muestra el checkout real de Mercado Pago, pero **no mueve dinero real** y es seguro
tenerlo en una demo pública. Para activarlo:

1. En el [panel de Mercado Pago](https://www.mercadopago.com.pe/developers/panel/app), elige tu
   aplicación y selecciona el entorno **Prueba** (selector arriba a la izquierda).
2. Copia el **Access Token** de esa pestaña (empieza con `APP_USR-`; no lo confundas con el de
   Producción) y pégalo en `Payments__MercadoPago__AccessToken`.
3. Ve a **Configuración de Webhooks → Configurar** (en modo Prueba), pon como **URL de prueba**
   `https://fisiomarca.flyasp.net/api/payments/webhook` (usa tu dominio si es otro), marca el evento
   **Order (Mercado Pago)** y guarda. La API de Orders no usa `notification_url` dentro de la orden.
4. Revela y copia la **Firma secreta** en `Payments__MercadoPago__WebhookSecret`.
5. En **Scripting → Environment variables** de tu sitio en MonsterASP pon `Payments__Provider` a
   `MercadoPago`, `Payments__AllowFakeInProduction` a `false` (o bórrala), confirma que
   `App__FrontendUrl` es tu URL pública con `https://` y pulsa **Restart application**.
6. En la web, **regístrate con un correo terminado en `@testuser.com`** (por ejemplo
   `cliente.pago@testuser.com`): el sandbox solo acepta compradores de prueba con ese dominio. Las
   cuentas `@demo.com` no pueden pagar con Mercado Pago en modo prueba.
7. Reserva un servicio: en vez de la pantalla amarilla “PROVEEDOR DE PRUEBAS (FAKE)” debe abrirse el
   **checkout de Mercado Pago**. Paga con una **tarjeta nueva** de prueba (titular `APRO` aprueba,
   `OTHE` rechaza, `CONT` deja pendiente; documento `123456789`, vencimiento `11/30`, CVV `123`).
   Si el botón **Pagar** sigue deshabilitado, prueba en una ventana incógnito sin sesión de Mercado
   Pago.
8. Comprueba que vuelve a `/pago/{referencia}` como **Aprobado**, la cita queda **Programada** y el
   panel del administrador suma el importe en **Cobrado (S/)**. En la API, `GET /api/payments/{referencia}`
   debe mostrar `"provider": "MercadoPago"` y `"canSimulate": false`.

Las órdenes que queden pendientes (carrito abandonado) vencen solas a los 15 minutos y liberan la
franja. Para saber si el webhook llegó de verdad, el estado también se consulta al abrir
`/pago/{referencia}` y desde el worker de vencimiento.

Para volver al pago simulado (por ejemplo si caducan las credenciales de prueba), pon
`Payments__Provider=Fake` y `Payments__AllowFakeInProduction=true`, borra o ignora las credenciales
de Mercado Pago y pulsa **Restart application**.

## 4. Publicar desde Visual Studio

1. Abre `FisioMarca.sln` y, en el Explorador de soluciones, haz clic derecho sobre el proyecto
   **FisioMarca.Api** → **Publish** (Publicar).
2. Elige **Import profile** (Importar perfil) y selecciona el archivo `.publishSettings` que
   descargaste.
3. Pulsa **Publish** (Publicar). En la primera publicación verás en la salida que se ejecutan
   `npm ci` y `npm run build` (tarda unos 30 segundos) y que la web compilada se copia en `wwwroot`.
4. Visual Studio detiene el sitio un momento, sube los archivos y lo reinicia automáticamente.

En el primer arranque la API aplica las migraciones y siembra la base automáticamente: 5 categorías,
14 servicios, cuentas demo, 32 clientes ficticios y unas 400 citas de ejemplo. Puede tardar unos
segundos; recarga la página si la primera carga no responde.

No hace falta configurar migraciones en el perfil de publicación: la aplicación se encarga sola al
arrancar. Si Visual Studio muestra la sección **Database / Entity Framework Migrations**, déjala vacía.

## 5. Comprobar que quedó bien

- `https://tu-sitio.runasp.net/api/health` debe responder `{"status":"ok"}`.
- Abre la portada, `/servicios` (las 14 tarjetas con imagen), `/nosotros`, `/contacto` y una ruta
  inexistente (debe mostrar la página 404 propia, no la de IIS).
- Inicia sesión con las cuentas demo: `cliente@demo.com` / `Cliente1234` (cliente) o
  `admin@demo.com` / `Admin1234` (administrador). Prueba una reserva con el pago **Fake** o, si
  activaste Mercado Pago en modo prueba, con un cliente registrado con correo `@testuser.com` y una
  tarjeta de prueba (ver sección 3.1).
- **Buscadores**: `https://tu-sitio.runasp.net/robots.txt` y `/sitemap.xml` deben abrirse como
  archivos de texto (no como la web). El `sitemap.xml` del repositorio lista las páginas públicas de
  `fisiomarca.flyasp.net`; si publicas en otro dominio, cambia las direcciones en
  `frontend/public/robots.txt` y `frontend/public/sitemap.xml`. Aparecer en Google tarda días o
  semanas; puedes avisar a Google desde [Search Console](https://search.google.com/search-console)
  (verifica la propiedad con la etiqueta HTML que te indique).
- **Vista previa al compartir**: `index.html` incluye las etiquetas Open Graph/Twitter y la imagen
  `frontend/public/images/og-fisiomarca.png` (1200×630); ambas usan el dominio de la demo, cámbialo
  si publicas en otro.
- **HTTPS**: en el plan Free se activa gratis pidiéndolo por ticket de soporte desde el panel. Cuando
  esté activo, abre siempre con `https://`; la cookie de sesión se marca `Secure` automáticamente.

## 6. Actualizaciones y cuidados

- **Para actualizar**: haz los cambios y pulsa **Publish** otra vez. La web se recompila y se sube
  todo; el sitio se reinicia en segundos. La base de datos **no se borra** al republicar.
- Editar archivos directamente en el panel de MonsterASP no sirve a largo plazo: la siguiente
  publicación los sobrescribe.
- **No subas** el archivo `.publishSettings` al repositorio (está en `.gitignore`).
- La base tiene 1 GB y el sitio 256 MB de RAM en el plan Free. Si algún día la demo se llena de citas
  de prueba, puedes borrar las citas creadas o recrear la base desde el panel.
- Las contraseñas demo son públicas por diseño; no las reutilices en un proyecto real ni actives
  pagos reales con esas cuentas.

## 7. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| Error 500.30 / 500 al abrir | Falta una variable de entorno o la cadena de conexión no es la local | Revisa las variables de la sección 3 y los logs del sitio en el panel; reinicia la aplicación. |
| Error de conexión a SQL Server | Se usó la cadena remota o falta `TrustServerCertificate=True;Encrypt=True` | Usa la cadena **local** de tu base y añade esos parámetros si faltan. |
| `/servicios` da 404 de IIS | No se publicó `wwwroot` (la web React no se compiló) | Vuelve a publicar desde Visual Studio y comprueba en la salida que corrieron `npm ci` y `npm run build`. |
| No aparecen imágenes o estilos | Publicación incompleta o vieja en caché | Republica y recarga con Ctrl+F5. |
| El pago simulado no funciona en línea | Falta `Payments__Provider=Fake` o `Payments__AllowFakeInProduction=true` | Añade ambas variables y reinicia la aplicación. |
| Al pagar sale la pantalla amarilla “PROVEEDOR DE PRUEBAS (FAKE)” | `Payments__Provider` sigue en `Fake` | Cambia a `MercadoPago` con el Access Token y la Firma secreta, y reinicia. |
| Error 500.30 al activar Mercado Pago | Faltan `Payments__MercadoPago__AccessToken` o `Payments__MercadoPago__WebhookSecret` | Agrega ambas credenciales y reinicia la aplicación. |
| El checkout de Mercado Pago no deja pagar o rechaza el correo | El sandbox solo acepta compradores de prueba | Regístrate con un correo terminado en `@testuser.com` y usa las tarjetas de prueba del panel. |
| El pago queda pendiente aunque Mercado Pago lo aprobó | URL o firma del webhook mal configurada | Revisa la URL `https://tu-sitio/api/payments/webhook`, el evento **Order (Mercado Pago)** y que la Firma secreta coincida. |
| Error al compilar React al publicar | Node/npm no están en el PATH de Visual Studio | Instala Node.js 24, cierra y reabre Visual Studio, y vuelve a publicar. |

## 8. Probar la publicación en local (opcional)

Puedes simular lo mismo que sube Visual Studio:

```powershell
dotnet publish src\FisioMarca.Api\FisioMarca.Api.csproj -c Release -o "$env:TEMP\fisiomarca-publish"
```

En la carpeta resultante estarán `FisioMarca.Api.dll` y `wwwroot\index.html` (React compilado).
Apuntando las variables de entorno a tu SQL Server local (como en `docker-compose.demo.yml`) la API
sirve la web completa en el puerto que elijas, igual que en MonsterASP.
