# Especificación funcional TO-BE — FisioMarca

> **Estado:** acordada. Sustituye al cuestionario [`02-preguntas-para-tobe.md`](02-preguntas-para-tobe.md), que se conserva como registro de las preguntas que dieron origen a estas decisiones.
> Este documento define **qué** debe hacer la aplicación y **cómo se comprueba**; los detalles de implementación viven en el código y en [`docs/design.md`](../design.md).

## 1. Propósito y alcance

FisioMarca reemplaza el monolito MVC original (los primeros commits del historial) por una **API REST .NET 10** y una **SPA React**, con Clean Architecture, SQL Server 2025, cuentas con Identity + JWT, reservas en línea, panel de administración con indicadores, exportación a PDF y Excel, y enlaces de contacto por WhatsApp.

El proyecto se construye por **porciones verticales**:

| Porción | Contenido | Estado |
|---|---|---|
| 1 | Sitio público, catálogo de servicios y datos semilla iniciales | Completada |
| 2 | Cuentas y seguridad (registro, login, JWT, roles, recuperación de contraseña, perfil) | Completada |
| 3 | Reservas del cliente (disponibilidad, creación, cancelación, reprogramación, "Mis reservas") | Completada |
| 4 | Panel de administración (servicios, reservas, dashboard con Ingresos, calendario, PDF y Excel) | Completada |
| 5 | Cierre (CI, publicación de imágenes, demo reproducible, E2E, README/caso de estudio) | Completada en código y automatización; URL pública pendiente de configurar los secretos del servidor |

## 2. Actores

| Actor | Descripción |
|---|---|
| **Visitante** | Persona sin sesión que consulta las páginas públicas y el catálogo. |
| **Cliente** | Usuario registrado con rol `Cliente`. Reserva y gestiona sus propias citas y su perfil. |
| **Administrador** | Usuario con rol `Admin`. Gestiona el catálogo, las citas, el dashboard y las exportaciones. |
| **Sistema** | Aplica las reglas de agenda, envía el correo de recuperación (a través de `IEmailSender`) y registra la fecha de creación de los datos. |

## 3. Decisiones de alcance (resumen TO-BE)

| Tema | Decisión |
|---|---|
| Sede y agenda | Una sola sede y una sola agenda para toda la clínica. |
| Duración de cita | Fija: **45 minutos** por servicio. No es configurable. |
| Franjas horarias | Cada **30 minutos**, dentro de 07:00–12:00 y 14:00–19:00. |
| Días de atención | **Lunes a viernes**. Sábados, domingos y feriados nacionales del Perú están bloqueados. |
| Catálogo | Categorías solo desde semilla (sin CRUD). Servicios administrables por el admin. |
| Registro | Abierto, sin verificación de email. Email único. |
| Contraseña | Mínimo 8 caracteres con al menos una mayúscula, una minúscula y un dígito. |
| Recuperación de contraseña | Token de Identity + abstracción `IEmailSender`: remitente falso/log en desarrollo y tests; SMTP configurable por variables de entorno en despliegue. |
| Gestión de usuarios | No hay pantalla de administración de usuarios. Solo admin de semilla y clientes autorregistrados. |
| Estados de cita | `Programada → Atendida` o `Programada → Cancelada`. Los estados finales no se revierten. |
| Reservas múltiples | Hasta **3 servicios** por reserva: una cita independiente de 45 min por servicio, consecutivas (máximo 135 min). Cada una se cancela o reprograma por separado. |
| Cancelación / reprogramación | Cliente: solo si faltan **≥ 24 h** para el inicio. Admin: sin esa restricción. Reprogramar actualiza el precio al precio vigente del servicio y mantiene `Programada`. |
| WhatsApp | Solo enlaces `wa.me`. Sin Twilio, sin notificaciones ni recordatorios automáticos. |
| Indicadores | Los del monolito original más **Ingresos (S/)**: suma de `ServicePrice` de las citas `Atendida` del rango. |
| Exportaciones | PDF (igual que en el monolito original: resumen + detalle) y Excel con ClosedXML. |
| Páginas públicas | Inicio, Servicios y Nosotros, reutilizando textos e imágenes optimizadas del monolito original. |
| Datos de ejemplo | Servicios reales del monolito original con precios coherentes, clientes y citas ficticias repartidas en meses y estados. Cuentas demo documentadas en el README (no se muestran en la interfaz). |

## 4. Reglas de negocio

### 4.1 Clínica y agenda

| ID | Regla |
|---|---|
| RN-AG-01 | La clínica tiene una única agenda: no puede existir más de una cita que se solape en el tiempo. |
| RN-AG-02 | Toda cita dura exactamente **45 minutos**, independientemente del servicio. |
| RN-AG-03 | Las horas de inicio posibles se repiten cada **30 minutos**: 07:00, 07:30… y 14:00, 14:30… |
| RN-AG-04 | Una cita debe empezar y terminar dentro del mismo bloque horario: mañana 07:00–12:00 o tarde 14:00–19:00. En la mañana la última hora de inicio es 11:00 y en la tarde, 18:00. No se cruza el receso de 12:00 a 14:00. |
| RN-AG-05 | Solo se admiten citas de **lunes a viernes**. |
| RN-AG-06 | Los **feriados nacionales del Perú** se bloquean como si fueran domingo. La lista se carga desde la semilla/configuración y se valida contra la fuente oficial (gob.pe / El Peruano) antes de implementar la porción 3. Incluye feriados fijos y movibles (Jueves y Viernes Santo). |
| RN-AG-07 | Todas las reglas de tiempo (horario, día, feriado, "ya pasó", 24 h de antelación) se evalúan en hora de Lima (`America/Lima`, UTC-5, sin horario de verano). Las fechas se almacenan en UTC y la SPA las muestra en hora local. |
| RN-AG-08 | Para calcular "ahora" la aplicación usa `TimeProvider`, de modo que las reglas se puedan probar con fechas controladas. |

### 4.2 Catálogo

| ID | Regla |
|---|---|
| RN-CAT-01 | El catálogo público muestra solo servicios **activos** cuya categoría también esté activa, ordenados por nombre. |
| RN-CAT-02 | Las categorías solo se crean/modifican mediante semilla o migración; no hay CRUD de categorías en la aplicación. |
| RN-CAT-03 | La búsqueda por texto (`search`) busca de forma literal en nombre, descripción y nombre de categoría, sin distinguir mayúsculas. Los caracteres comodín (`%`, `_`, `[`) se buscan como texto, no como comodines. |
| RN-CAT-04 | El filtro de categoría (`categoryId`) y el de precio máximo (`maxPrice`) son opcionales y se combinan entre sí y con la búsqueda. Valores vacíos o ≤ 0 se ignoran. |
| RN-CAT-05 | Un servicio puede quedar sin categoría; la categoría es opcional. |
| RN-CAT-06 | Los servicios no se eliminan físicamente cuando tienen historial: se desactivan. Un servicio inactivo no se puede reservar. |
| RN-CAT-07 | El precio se expresa en soles peruanos (`S/`) con dos decimales. |

### 4.3 Cuentas y seguridad

| ID | Regla |
|---|---|
| RN-SEG-01 | El registro es abierto para cualquier persona y no requiere verificación de email. |
| RN-SEG-02 | El email es único y se normaliza (sin distinguir mayúsculas). |
| RN-SEG-03 | La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un dígito. Se almacena con el hash de ASP.NET Core Identity. |
| RN-SEG-04 | El registro crea el usuario con rol `Cliente`. El rol `Admin` solo se asigna desde la semilla. |
| RN-SEG-05 | El teléfono es opcional en el registro y se puede editar en el perfil. Se usa solo para construir enlaces `wa.me`. |
| RN-SEG-06 | Autenticación: JWT de acceso de vida corta + refresh token en cookie `HttpOnly`; contraseñas nunca en tokens ni logs. Los endpoints de cliente exigen rol `Cliente` (o `Admin`) y los de administración, rol `Admin`. |
| RN-SEG-07 | Todo cliente solo puede ver y modificar sus propios datos y citas. Si intenta acceder a un recurso ajeno, la API responde `404` (no revela que existe). |
| RN-SEG-08 | Recuperación de contraseña: se solicita por email; si la cuenta existe se envía un enlace con token de Identity (un solo uso, vigencia limitada a 2 horas); la respuesta al solicitante es siempre genérica, exista o no el email. El restablecimiento invalida la contraseña anterior. |
| RN-SEG-09 | El envío de correo se hace mediante `IEmailSender`. En desarrollo y tests se usa un remitente falso que registra el mensaje; en despliegue se configura SMTP (por ejemplo, Brevo o Gmail con contraseña de aplicación) solo con variables de entorno, sin cambiar código. |
| RN-SEG-10 | El login tiene limitación de intentos (rate limiting). |
| RN-SEG-11 | No existe pantalla de administración de usuarios. Solo hay un administrador de semilla y los clientes que se registren. |

### 4.4 Reservas

| ID | Regla |
|---|---|
| RN-RES-01 | Para reservar, el cliente elige de uno a tres servicios activos, una fecha y una hora de inicio disponible, y notas opcionales. |
| RN-RES-02 | La reserva nace directamente en estado `Programada`; no necesita confirmación del administrador. |
| RN-RES-03 | Con varios servicios se crea **una cita independiente por servicio**, de 45 minutos cada una, consecutivas (`inicio`, `inicio + 45 min`, `inicio + 90 min`…), todas en el mismo bloque horario y sin solapes. |
| RN-RES-04 | Cada cita guarda una instantánea del nombre del servicio y de su `ServicePrice` al momento de reservar. Cambios posteriores en el servicio no alteran citas ya creadas. |
| RN-RES-05 | No se puede reservar en una fecha u hora pasada, fuera de horario, en sábado, domingo o feriado, ni en una franja ya ocupada. |
| RN-RES-06 | La creación de citas se hace de forma atómica: si una de las citas de la reserva múltiple no cabe, no se crea ninguna. |
| RN-RES-07 | Un cliente puede tener varias citas `Programada` en fechas distintas (o consecutivas si las reservó juntas), pero nunca dos citas solapadas. |
| RN-RES-08 | La disponibilidad se consulta por fecha y lista de servicios: devuelve las franjas de 30 minutos indicando si están disponibles, ocupadas, pasadas o fuera de horario. |
| RN-RES-09 | Una reserva admite como máximo **3 servicios** (3 × 45 min = 135 min consecutivos). La API rechaza con `400` más de tres servicios y el carrito no permite agregar un cuarto. |

### 4.5 Estados, cancelación y reprogramación

| ID | Regla |
|---|---|
| RN-EST-01 | Estados posibles: `Programada`, `Atendida`, `Cancelada`. |
| RN-EST-02 | `Programada → Atendida`: solo el administrador y solo cuando la hora de inicio ya pasó (`ahora ≥ inicio`). |
| RN-EST-03 | `Programada → Cancelada`: el cliente solo si `inicio − ahora ≥ 24 h`; el administrador en cualquier momento mientras la cita siga `Programada`. |
| RN-EST-04 | `Atendida` y `Cancelada` son finales e irreversibles. No se modifica una cita `Atendida` ni se reprograma una `Cancelada`. |
| RN-EST-05 | Reprogramar cambia fecha/hora (y, si se indica, el servicio) de una cita `Programada`; el cliente requiere `inicio − ahora ≥ 24 h` y el administrador está exento. La nueva franja debe estar disponible. |
| RN-EST-06 | Al reprogramar, el precio de la cita se actualiza al precio vigente del servicio y el estado sigue siendo `Programada`. |
| RN-EST-07 | En una reserva múltiple, cancelar o reprogramar una cita no afecta a las demás; cada una se gestiona por separado. |

### 4.6 Administración, indicadores y exportaciones

| ID | Regla |
|---|---|
| RN-ADM-01 | El administrador puede crear, editar, activar y desactivar servicios (nombre, descripción, precio en S/, categoría existente, imagen opcional). No crea ni elimina categorías. |
| RN-ADM-02 | El administrador ve todas las citas, puede filtrarlas y puede cambiar su estado según RN-EST-02 y RN-EST-03, o reprogramarlas según RN-EST-05. |
| RN-IND-01 | Indicadores por rango: total de citas, programadas, atendidas, canceladas, tasa de cancelación (`canceladas / total`), reservas por día, top de servicios, próximas 24 horas y calendario mensual. |
| RN-IND-02 | **Ingresos (S/)** = suma del `ServicePrice` de las citas en estado `Atendida` cuya fecha de inicio cae dentro del rango elegido. Las citas canceladas o programadas no suman. |
| RN-IND-03 | Rangos disponibles: hoy, semana, mes y personalizado (fecha desde y hasta). Los límites del rango se calculan en hora de Lima. |
| RN-IND-04 | La tasa de cancelación con 0 citas se muestra como 0 %. |
| RN-EXP-01 | Exportación a PDF igual que en el monolito original: resumen del rango + tabla de citas. |
| RN-EXP-02 | Exportación a Excel (`.xlsx`, ClosedXML) con el mismo contenido que el PDF. Ambas respetan los filtros y el rango activos. |

### 4.7 WhatsApp

| ID | Regla |
|---|---|
| RN-WA-01 | Solo se usan enlaces `https://wa.me/<número>?text=<mensaje>` que abren WhatsApp con un mensaje precargado. No hay envío automático, ni API de WhatsApp, ni Twilio, ni recordatorios. |
| RN-WA-02 | El número público de la clínica es `+51 923 153 028`. El enlace genérico "Escríbenos por WhatsApp" aparece en la web pública y en "Mis reservas". |
| RN-WA-03 | En el panel, el botón "Avisar por WhatsApp" solo se muestra si el cliente tiene teléfono registrado. El mensaje se precarga con los datos de la cita; el administrador decide si lo envía. |
| RN-WA-04 | El teléfono se normaliza a formato internacional para `wa.me` (por defecto Perú, `+51`). |

### 4.8 Datos semilla y cuentas demo

| ID | Regla |
|---|---|
| RN-SEED-01 | La semilla es idempotente: si los datos ya existen, no se duplican ni se sobrescriben. |
| RN-SEED-02 | Categorías (5) y servicios (14) provienen del monolito original, con descripciones e imágenes optimizadas y precios de ejemplo coherentes en soles. Ver tabla en la sección 9. |
| RN-SEED-03 | Se crean clientes ficticios y citas de ejemplo repartidas en varios meses y en los tres estados, para que el dashboard y los gráficos tengan datos realistas. Sin datos de clientes reales. |
| RN-SEED-04 | Cuentas demo: `admin@demo.com` (rol `Admin`) y `cliente@demo.com` (rol `Cliente`), con contraseñas de demostración documentadas en el README (no se muestran en la interfaz). No se usan en un entorno real. |
| RN-SEED-05 | Los feriados nacionales del Perú se cargan en la semilla de la porción 3. |

## 5. Requisitos funcionales

### 5.1 Sitio público (porción 1)

- **RF-PUB-01 Inicio** — Portada con propuesta de valor, beneficios, servicios destacados, categorías, pasos de atención, historias de recuperación y llamada a la acción. El botón "Reservar cita" lleva al flujo de reserva (en la porción 1, al catálogo).
- **RF-PUB-02 Servicios** — Catálogo con búsqueda por texto (con retardo de 350 ms), filtro por categoría y precio máximo (deslizador de S/ 50 a S/ 100 en pasos de S/ 5; 100 equivale a "sin filtro" y el filtro se aplica al soltar el deslizador o pulsar "Aplicar"). Los filtros se reflejan en la URL para compartir enlaces. Muestra estados de carga, error con reintento y resultado vacío con opción de limpiar filtros.
- **RF-PUB-03 Nosotros** — Contenido institucional del monolito original (quiénes somos, valores, visión, misión, enfoque, instalaciones y ubicación) con imágenes optimizadas.
- **RF-PUB-04 Navegación y pie** — Menú con Inicio, Servicios, Nosotros y CTA "Reservar cita"; menú móvil accesible; pie con contacto, WhatsApp, redes sociales, navegación y ubicación. Página 404 para rutas desconocidas.
- **RF-PUB-05 API pública** — `GET /api/health`, `GET /api/categories` y `GET /api/services?search=&categoryId=&maxPrice=`. Documentación OpenAPI/Scalar solo en desarrollo.

### 5.2 Cuentas y seguridad (porción 2)

- **RF-CUENTA-01 Registro** — Nombre completo, email, contraseña y confirmación; teléfono opcional. Crea el cliente y, si se solicita, inicia sesión.
- **RF-CUENTA-02 Inicio de sesión** — Email y contraseña. Admin entra al panel; cliente, a la web o a "Mis reservas".
- **RF-CUENTA-03 Cierre de sesión** — Revoca el refresh token y limpia la cookie.
- **RF-CUENTA-04 Perfil** — Ver y editar nombre y teléfono; cambiar contraseña solicitando la actual.
- **RF-CUENTA-05 Recuperar contraseña** — Solicitar enlace por email, restablecer con token y volver a iniciar sesión.
- **RF-CUENTA-06 Sesión persistente** — La SPA renueva el JWT con el refresh token al recargar; si el refresh falla, redirige a login.

### 5.3 Reservas del cliente (porción 3)

- **RF-RES-01 Consultar disponibilidad** — Elegir de uno a tres servicios y una fecha (calendario restringido a días hábiles no feriados) y ver las franjas disponibles.
- **RF-RES-02 Reservar** — Confirmar la reserva; se muestran servicio(s), fecha, hora, duración total y precio total antes de confirmar.
- **RF-RES-03 Mis reservas** — Listado de citas del cliente (fecha, hora, servicio, precio, estado, notas), con acciones de cancelar y reprogramar cuando corresponde, y enlace de contacto por WhatsApp.
- **RF-RES-04 Cancelar** — Con confirmación; solo si se cumple la regla de 24 h.
- **RF-RES-05 Reprogramar** — Elegir nueva fecha/hora disponible; se aplica el precio vigente.

### 5.4 Panel de administración (porción 4)

- **RF-ADMIN-01 Dashboard** — Indicadores, gráficos y calendario mensual con selector de rango (hoy, semana, mes, personalizado).
- **RF-ADMIN-02 Servicios** — Listado, alta, edición, activación/desactivación.
- **RF-ADMIN-03 Reservas** — Listado filtrable por rango, estado, cliente o servicio; cambio de estado, reprogramación y botón "Avisar por WhatsApp".
- **RF-ADMIN-04 Exportar** — Descarga de PDF y Excel del rango/filtros activos.
- **RF-ADMIN-05 Navegación** — Acceso visible a reservas, servicios y dashboard; enlace para volver a la web pública.

### 5.5 Cierre, CI y demo (porción 5)

- **RF-CIERRE-01 Carga diferida** — Las rutas públicas distintas de la portada y todas las rutas del panel se cargan bajo demanda con un indicador accesible; la portada y el layout público forman el bundle inicial.
- **RF-CIERRE-02 Integración continua** — Cada push a `main` y cada pull request ejecutan en GitHub Actions los tests del backend, el lint y build del frontend y los tests E2E contra la pila Docker Compose; los reportes y logs quedan como artefactos.
- **RF-CIERRE-03 Publicación y despliegue** — Un push a `main` con CI en verde publica las imágenes de `api` y `web` en GHCR (`latest` y `sha-<commit>`). El workflow de despliegue las instala por SSH en un servidor con Docker usando `docker-compose.demo.yml`, fija el tag del commit probado, escribe el `.env` en el servidor y comprueba `/api/health`. Si faltan secretos, no falla y deja un aviso.
- **RF-CIERRE-04 Demo tipo producción** — La API corre en `Production` (sin OpenAPI/Scalar), solo `web` (nginx) publica puerto, `db` y `api` quedan en la red interna, con reinicio automático, healthcheck de SQL Server, SMTP opcional por variables de entorno, cabeceras de seguridad y proxy confiable para HTTPS.
- **RF-CIERRE-05 Base limpia y documentación** — Existen scripts para reiniciar la demo con una base solo de semilla y documentación final: README, guía de despliegue y caso de estudio.

## 6. Criterios de aceptación

Los criterios usan el formato Dado / Cuando / Entonces y se traducen en tests automatizados.

### 6.1 Catálogo público (porción 1)

**CA-CAT-01 — Listado del catálogo**
- Dado que la base tiene las 5 categorías y 14 servicios activos de la semilla,
- cuando un visitante solicita `GET /api/services`,
- entonces recibe 200 con los 14 servicios ordenados por nombre, cada uno con su categoría, precio e imagen.

**CA-CAT-02 — Filtro por categoría**
- Dado el catálogo semilla,
- cuando se filtra por la categoría "Neurología Funcional",
- entonces solo se devuelven "Parálisis facial" y "Rehabilitación de ACV".

**CA-CAT-03 — Búsqueda por texto**
- Dado el catálogo semilla,
- cuando se busca "masaje",
- entonces se devuelven los servicios cuyo nombre, descripción o categoría lo contienen: "Descarga muscular", "Masaje descontracturante", "Masaje reductor", "Masaje relajante" y "Piedras calientes".
- Y una búsqueda con `%` no devuelve todos los servicios, sino solo los que contienen el carácter literal.

**CA-CAT-04 — Filtros combinados y precio máximo**
- Dado el catálogo semilla,
- cuando se filtra por la categoría "Masajes y Técnicas Manuales", texto "masaje" y precio máximo S/ 70,
- entonces solo se devuelven "Descarga muscular" (S/ 60) y "Masaje relajante" (S/ 70); quedan fuera "Masaje descontracturante" (S/ 80), "Masaje reductor" (S/ 90) y "Piedras calientes" (S/ 95).
- Y con `maxPrice=60` se devuelven solo 3 servicios de hasta S/ 60.

**CA-CAT-05 — Servicios o categorías inactivos**
- Dado un servicio inactivo o una categoría inactiva,
- cuando se consulta el catálogo público,
- entonces el servicio no aparece (y su categoría tampoco aparece en `GET /api/categories`).

**CA-CAT-06 — SPA de servicios**
- Dado que el visitante está en `/servicios`,
- cuando escribe "masaje" en el buscador,
- entonces, tras el retardo de búsqueda, la URL incluye `q=masaje`, se consulta la API y se muestran 5 resultados.
- Y al pulsar "Limpiar filtros" se recuperan los 14 servicios.

### 6.2 Cuentas y seguridad (porción 2)

**CA-SEG-01 — Registro válido**
- Dado un email no registrado y una contraseña que cumple la política,
- cuando el visitante se registra,
- entonces se crea un cliente con rol `Cliente`, puede iniciar sesión y el email no puede volver a registrarse (comparación sin distinguir mayúsculas).

**CA-SEG-02 — Registro inválido**
- Dado un email ya registrado o una contraseña que no cumple la política (menos de 8 caracteres o sin mayúscula, minúscula o dígito),
- cuando el visitante intenta registrarse,
- entonces la API responde `400` con un mensaje claro y no crea la cuenta.

**CA-SEG-03 — Acceso a recursos**
- Dado un cliente autenticado,
- cuando intenta ver o modificar una cita o un dato de otro cliente,
- entonces la API responde `404`.
- Y cuando un cliente intenta acceder a un endpoint de administración, la API responde `403`.

**CA-SEG-04 — Recuperación de contraseña**
- Dado un email registrado,
- cuando se solicita la recuperación,
- entonces se envía (mediante `IEmailSender`) un enlace con token de Identity y la respuesta HTTP es genérica.
- Y cuando se usa ese token para fijar una contraseña nueva que cumple la política, el cliente puede iniciar sesión con la nueva y no con la anterior.
- Y un token inválido, vencido (más de 2 horas) o reutilizado es rechazado.

**CA-SEG-05 — Cuenta inexistente**
- Dado un email no registrado,
- cuando se solicita la recuperación,
- entonces la respuesta HTTP es igual de genérica que en CA-SEG-04 y no se envía ningún correo.

### 6.3 Reservas y agenda (porción 3)

**CA-RES-01 — Reserva simple**
- Dado un cliente autenticado y una franja libre de lunes a viernes dentro del horario,
- cuando reserva un servicio,
- entonces se crea una cita `Programada` de 45 minutos con el precio vigente del servicio y la franja deja de ofrecerse como disponible.

**CA-RES-02 — Reserva múltiple**
- Dado un cliente que elige tres servicios y una franja libre donde caben tres citas consecutivas,
- cuando confirma la reserva,
- entonces se crean tres citas independientes de 45 minutos, consecutivas, cada una con su propio `ServicePrice`, todas `Programada`.
- Y si la tercera cita no cabe en el bloque, no se crea ninguna y la API responde `409`.
- Y si intenta reservar más de tres servicios, la API rechaza la solicitud con `400` y no crea ninguna cita.

**CA-RES-03 — Franjas no disponibles**
- Dado un día sábado, domingo o feriado, o una franja fuera de 07:00–12:00 / 14:00–19:00, o una franja ya ocupada, o una fecha pasada,
- cuando se consulta la disponibilidad o se intenta reservar,
- entonces la franja no se ofrece como disponible y la API rechaza la reserva con `400`/`409` según el caso.
- Y en la mañana no se ofrece 11:30 como inicio, ni 18:30 en la tarde.

**CA-RES-04 — Concurrencia**
- Dadas dos solicitudes simultáneas para la misma franja libre,
- cuando ambas intentan reservar,
- entonces solo una tiene éxito y la otra recibe `409`; nunca quedan dos citas solapadas.

**CA-CAN-01 — Cancelación del cliente con 24 h o más**
- Dada una cita `Programada` de un cliente que empieza dentro de 24 horas o más,
- cuando el cliente la cancela,
- entonces pasa a `Cancelada`, la franja vuelve a estar disponible y las demás citas de la reserva múltiple no cambian.

**CA-CAN-02 — Cancelación del cliente con menos de 24 h**
- Dada una cita `Programada` de un cliente que empieza en menos de 24 horas,
- cuando el cliente intenta cancelarla,
- entonces la API responde `400`/`422` con un mensaje explicativo y la cita sigue `Programada`.

**CA-CAN-03 — Cancelación del administrador**
- Dada una cita `Programada` (en cualquier momento, incluso en menos de 24 horas),
- cuando el administrador la cancela,
- entonces pasa a `Cancelada` y la franja se libera.

**CA-CAN-04 — Reprogramación**
- Dada una cita `Programada` y una nueva franja libre,
- cuando el cliente (con ≥ 24 h) o el administrador (sin restricción) la reprograma,
- entonces la cita mantiene su estado `Programada`, cambia de fecha/hora y su precio se actualiza al precio vigente del servicio.
- Y si la nueva franja está ocupada o no es válida, la cita no cambia y la API responde `409`/`400`.

**CA-CAN-05 — Estados finales**
- Dadas una cita `Atendida` o `Cancelada`,
- cuando alguien intenta cancelarla, reprogramarla o cambiar su estado,
- entonces la API rechaza la operación y la cita no cambia.

**CA-EST-01 — Marcar como atendida**
- Dada una cita `Programada` cuya hora de inicio ya pasó,
- cuando el administrador la marca como `Atendida`,
- entonces queda `Atendida`.
- Y si la hora de inicio aún no ha llegado, la API lo rechaza.

### 6.4 Administración, indicadores y exportaciones (porción 4)

**CA-ADM-01 — Gestión de servicios**
- Dado el administrador autenticado,
- cuando crea o edita un servicio con datos válidos,
- entonces aparece actualizado en el catálogo público si está activo y en el listado del panel.
- Y cuando lo desactiva, desaparece del catálogo público pero se conserva en el panel y en las citas históricas.

**CA-ADM-02 — Validación de servicios**
- Dados un nombre vacío, un precio ≤ 0 o una categoría inexistente,
- cuando el administrador intenta guardar el servicio,
- entonces la API responde `400` y no guarda cambios.

**CA-IND-01 — Ingresos**
- Dadas citas `Atendida`, `Programada` y `Cancelada` en el rango seleccionado,
- cuando se consulta el dashboard,
- entonces "Ingresos (S/)" es exactamente la suma de `ServicePrice` de las citas `Atendida` del rango, sin incluir programadas ni canceladas.
- Y al cambiar entre hoy, semana, mes y rango personalizado, los indicadores y la suma se recalculan para ese rango.

**CA-IND-02 — Tasa de cancelación**
- Dado un rango con 4 citas, 1 de ellas cancelada,
- cuando se consulta el dashboard,
- entonces la tasa de cancelación es 25 %. Con 0 citas es 0 %.

**CA-EXP-01 — Exportación PDF y Excel**
- Dado un rango y filtros activos en el panel de reservas,
- cuando el administrador exporta,
- entonces descarga un PDF y un Excel con el resumen del rango y la misma lista de citas que ve en pantalla.

**CA-WA-01 — Enlace de WhatsApp**
- Dado un cliente con teléfono registrado,
- cuando el administrador pulsa "Avisar por WhatsApp",
- entonces se abre `wa.me` con el número del cliente y un mensaje precargado con los datos de la cita.
- Y si el cliente no tiene teléfono, el botón no se muestra.

### 6.5 Cierre, CI y demo (porción 5)

**CA-CIERRE-01 — Carga diferida**
- Dado el build de producción,
- cuando el visitante abre la portada,
- entonces el bundle inicial no incluye Chart.js ni FullCalendar (las rutas del panel se piden como chunks separados) y el chunk principal ronda los 453 kB (146,8 kB gzip).
- Y al navegar a una ruta diferida se muestra un indicador de carga accesible hasta que la página está lista.

**CA-CIERRE-02 — Pipeline de CI**
- Dado un push a `main`,
- cuando se ejecuta `.github/workflows/ci.yml`,
- entonces pasan los jobs `backend` (154 tests con Testcontainers), `frontend` (lint + build) y `e2e` (pila Docker Compose + 8 tests Playwright), y solo entonces `publish` sube las imágenes a GHCR con `latest` y `sha-<commit>`.
- Y el job `e2e` publica el reporte de Playwright y los logs, y apaga la pila con `down -v` aunque falle.

**CA-CIERRE-03 — Demo reproducible y limpia**
- Dado `docker-compose.demo.yml` con `MSSQL_SA_PASSWORD`, `JWT_KEY` y `APP_FRONTEND_URL`,
- cuando se levanta con una base vacía,
- entonces la API corre en `Production` y solo `web` publica puerto; `/api/health` responde `200`; la base contiene 14 servicios activos, 15 cuentas de cliente (14 ficticias + `cliente@demo.com`), 143 citas de ejemplo (40 con fecha en diciembre de 2026) y las rutas `/scalar/v1` no exponen documentación.
- Y tras ejecutar los E2E, `scripts/reset-demo.ps1` / `scripts/reset-demo.sh` devuelven la base al estado solo de semilla.
- Y `GET /` incluye `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`; con `X-Forwarded-Proto: https` la cookie de refresh se emite `Secure`.

## 7. Requisitos no funcionales

| Área | Requisito |
|---|---|
| Diseño | UI moderna, no genérica, coherente con [`docs/design.md`](../design.md): paleta navy/navy-deep/electric/mist, tipografía Manrope Variable, animaciones con intención y panel de administración con identidad propia y tema claro/oscuro. |
| Responsive | Correcto en móvil (desde 360 px), tableta y escritorio; menú público móvil y drawer del panel accesibles; sin scroll horizontal (verificado con Playwright a 390 × 844). |
| Accesibilidad | HTML semántico, textos alternativos, foco visible, contraste WCAG AA en web pública y panel (temas claro y oscuro), `aria-*` en menús, filtros, paginación y gráficas, respeto a `prefers-reduced-motion`. Auditoría `axe-core` sin violaciones. |
| Rendimiento | Imágenes en WebP con `loading="lazy"` (excepto la del hero), fuentes locales con `@fontsource`, carga diferida por rutas (chunk inicial ~453 kB / 146,8 kB gzip), gzip y caché inmutable de assets con hash en nginx. |
| Seguridad | Secretos solo en `.env` o user-secrets; validación de entrada en todos los endpoints; CORS limitado al origen del frontend; sin stack traces en producción; OpenAPI/Scalar solo en Development; CSP y cabeceras de seguridad en nginx; cookie de refresh `Secure` en HTTPS. |
| Calidad | Cada porción incluye tests unitarios, de integración y de arquitectura (154 en total); 8 tests E2E con Playwright (escritorio y móvil); `dotnet test`, `npm run lint` y `npm run build` deben pasar en CI. |
| Operación | `docker compose up --build` levanta db + api + web en desarrollo; `docker-compose.demo.yml` hace lo propio en modo producción con solo `web` publicado. Imágenes en GHCR y despliegue por SSH automatizado. La API aplica migraciones y semilla al arrancar. |

## 8. Fuera de alcance

- OAuth con Google o Microsoft.
- Twilio, API de WhatsApp Business, notificaciones o recordatorios automáticos por email/WhatsApp.
- Verificación de email en el registro.
- Gestión de usuarios desde el panel (listar, desactivar, cambiar roles).
- CRUD de categorías.
- Varias sedes, agendas por profesional o recursos simultáneos.
- Duración de cita configurable.
- Pasarela de pagos, facturación electrónica o historias clínicas.
- Aplicación móvil nativa o multi-idioma (solo español, Perú).
- Recuperación de contraseña por SMS o teléfono.

## 9. Datos semilla

### 9.1 Categorías (5)

| Categoría | Descripción |
|---|---|
| Masajes y Técnicas Manuales | Terapias manuales y técnicas complementarias |
| Neurología Funcional | Tratamientos especializados para rehabilitación neurológica |
| Prevención y Bienestar Integral | Terapias enfocadas en prevención y salud integral |
| Recuperación Muscular y Articular | Tratamiento integral para lesiones musculares y articulares |
| Recuperación Postquirúrgica | Rehabilitación postoperatoria para recuperación funcional |

### 9.2 Servicios (14)

| Servicio | Categoría | Precio demo (S/) |
|---|---|---|
| Rehabilitación de ACV | Neurología Funcional | 100 |
| Parálisis facial | Neurología Funcional | 75 |
| Cervicalgia | Recuperación Muscular y Articular | 65 |
| Lumbalgia | Recuperación Muscular y Articular | 70 |
| Desgarros musculares | Recuperación Muscular y Articular | 85 |
| Lesiones de ligamentos | Recuperación Muscular y Articular | 90 |
| Rehabilitación postoperatoria | Recuperación Postquirúrgica | 85 |
| Vendaje neuromuscular | Recuperación Postquirúrgica | 50 |
| Masaje descontracturante | Masajes y Técnicas Manuales | 80 |
| Descarga muscular | Masajes y Técnicas Manuales | 60 |
| Masaje reductor | Masajes y Técnicas Manuales | 90 |
| Masaje relajante | Masajes y Técnicas Manuales | 70 |
| Piedras calientes | Masajes y Técnicas Manuales | 95 |
| Ventosas terapéuticas | Prevención y Bienestar Integral | 55 |

Los nombres, descripciones e imágenes provienen del monolito original; los precios son de ejemplo, están distribuidos de S/ 50 a S/ 100 para que el filtro de precio muestre cambios en cada tramo de S/ 5 y se pueden ajustar desde el panel.

### 9.3 Clientes, citas y cuentas demo (porciones 2–5)

- Un administrador demo (`admin@demo.com`, contraseña `Admin1234`) y un cliente demo (`cliente@demo.com`, contraseña `Cliente1234`), creados por la semilla con contraseñas de demostración publicadas en el README. La interfaz no muestra estas credenciales.
- **14 clientes ficticios** con emails `@demo.com` (contraseña `Cliente1234`) y teléfonos ficticios, para que Clientes tenga 15 registros y pagine en dos páginas.
- Alrededor de **140 citas de ejemplo** (143 en diciembre de 2026: 40 en el mes, 18 `Programada`, 100 `Atendida` y 25 `Cancelada`) repartidas en varios meses y en los tres estados, incluyendo servicios con distintos precios para que "Ingresos", los gráficos, el calendario, los filtros y la paginación sean representativos. Las citas `Atendida` pasadas suman ingresos; las futuras están `Programada`.
- La semilla es idempotente y no pisa datos existentes. Ejecutar los tests E2E añade datos de prueba; para la demo se reinicia con `scripts/reset-demo.ps1` / `scripts/reset-demo.sh`.
- Ningún dato de cliente real.

## 10. Supuestos y riesgos

| Tema | Supuesto / mitigación |
|---|---|
| Feriados | La lista oficial puede cambiar por ley. Se validará contra gob.pe antes de la porción 3 y se guardará en la base para poder actualizarla sin tocar lógica. |
| Zona horaria | Perú no tiene horario de verano (UTC-5 todo el año). Se evalúa con `TimeProvider` y una zona horaria configurables. |
| Concurrencia en la agenda | Se protege con una restricción única/transacción en base de datos; los tests de integración cubrirán dos reservas simultáneas de la misma franja. |
| Correo real | En la demo desplegada SMTP puede no estar configurado; el remitente de desarrollo registra el enlace de recuperación en el log. En producción se configuran las credenciales SMTP por variables de entorno. |
| Cuentas demo | Son públicas por diseño para que cualquiera pruebe la demo. No se deben reutilizar esas contraseñas en un entorno real. |
| Datos del monolito original | Los textos e imágenes institucionales se reutilizan optimizados; no se copian datos personales de clientes. |

## 11. Trazabilidad con las porciones

| Porción | Reglas / requisitos | Criterios de aceptación |
|---|---|---|
| 1 — Sitio público y catálogo | RN-CAT-01 a 07, RN-SEED-01/02, RF-PUB-01 a 05 | CA-CAT-01 a 06 |
| 2 — Cuentas y seguridad | RN-SEG-01 a 11, RF-CUENTA-01 a 06 | CA-SEG-01 a 05 |
| 3 — Reservas del cliente | RN-AG-01 a 08, RN-RES-01 a 09, RN-EST-01 a 07, RN-WA-01/02/04, RN-SEED-03/05, RF-RES-01 a 05 | CA-RES-01 a 04, CA-CAN-01 a 05, CA-EST-01, CA-WA-01 |
| 4 — Panel de administración | RN-ADM-01/02, RN-IND-01 a 04, RN-EXP-01/02, RN-WA-03, RN-SEED-03/04, RF-ADMIN-01 a 05 | CA-ADM-01/02, CA-IND-01/02, CA-EXP-01, CA-WA-01 |
| 5 — Cierre, CI y demo | RF-CIERRE-01 a 05, NFR (diseño, rendimiento, seguridad, calidad, operación) | CA-CIERRE-01 a 03; suite E2E y pipeline de `.github/workflows/` |

## 12. Glosario

| Término | Significado |
|---|---|
| **Franja** | Hora de inicio posible (cada 30 minutos) dentro del horario de atención. |
| **Bloque horario** | Mañana (07:00–12:00) o tarde (14:00–19:00). Una cita no puede cruzar el receso del mediodía. |
| **Cita** | Reserva de un servicio para una fecha y hora, con estado y precio propio. |
| **Reserva múltiple** | Conjunto de citas consecutivas creadas al reservar varios servicios a la vez; cada una es independiente. |
| **`ServicePrice`** | Precio del servicio congelado en la cita al momento de reservar o reprogramar. |
| **Ingresos (S/)** | Suma de `ServicePrice` de las citas `Atendida` dentro del rango consultado. |
| **Feriado** | Día no laborable a nivel nacional en Perú; la clínica no atiende citas ese día. |
