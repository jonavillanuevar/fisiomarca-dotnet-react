# Análisis funcional AS-IS — Monolito MVC original

> **Estado: borrador para revisión.**
> Este documento describe lo que hace el **monolito MVC original** (ASP.NET Core MVC + MySQL, primeros commits del historial) tal como se deduce de su código. No es el alcance de esta implementación: sirve de base para decidir qué se conserva, qué se corrige y qué se añade.

## 1. Contexto

FisioMarca es una clínica de fisioterapia en Lima (Perú). Ofrece servicios de fisioterapia y masajes, atiende por WhatsApp y redes sociales, y agenda citas en una única agenda para toda la clínica.

Datos operativos observados en el monolito original:

- Moneda: soles (`S/`).
- Horario de atención: **07:00–12:00** y **14:00–19:00**.
- Agenda única: como máximo **una cita simultánea** por franja.
- Duración por servicio: configurable (por defecto 45 minutos), aunque el panel no permite cambiarla.
- El cliente reserva uno o varios servicios seguidos; se crea una cita por servicio, consecutivas en el tiempo.

## 2. Actores

| Actor | Descripción | Cómo se reconoce en el monolito original |
|---|---|---|
| **Visitante** | Persona sin sesión que consulta la web y el catálogo. | Sin sesión. |
| **Cliente** | Usuario registrado que reserva y gestiona sus citas. | Sesión iniciada + rol `Cliente`. |
| **Administrador** | Dueño o personal que gestiona servicios, reservas y el panel de indicadores. | Rol `admin`/`administrador` **o** email de una lista fija en el código. |

## 3. Mapa de módulos

| Módulo | Qué incluye |
|---|---|
| Público | Inicio, Nosotros, catálogo de servicios con búsqueda y filtros. |
| Cuentas | Registro, inicio y cierre de sesión, cambio de contraseña, panel del cliente (perfil y mis reservas). |
| Reservas | Disponibilidad horaria, creación de reservas, listado, reprogramación y cancelación. |
| Administración | Dashboard con indicadores, gráficos, calendario, listado de reservas, gestión de servicios y exportación a PDF. |

## 4. Detalle funcional

### 4.1 Módulo público

- **RF-01 Inicio** — Página de presentación de la clínica con los servicios activos, contenido estático de bienvenida, historias e imágenes; pie de página con contacto, WhatsApp, redes sociales y mapa.
- **RF-02 Nosotros** — Contenido estático de la clínica (misión, visión, valores, equipo y sedes).
- **RF-03 Catálogo de servicios** — Lista los servicios **activos** ordenados por nombre, con nombre, descripción, precio, duración, imagen y categoría. Permite:
  - búsqueda por texto (`q`) en nombre, descripción y categoría (ignorando tildes en categorías);
  - filtrar por precio máximo (tope 300, por defecto 300);
  - filtrar por categoría (por nombre exacto).

### 4.2 Módulo de cuentas

- **RF-04 Registro** — Nombre completo, email, contraseña (mínimo 6 caracteres) y confirmación. Comprueba que el email no exista, crea un `Client` y un `User` con rol `Cliente`, e inicia sesión automáticamente.
- **RF-05 Inicio de sesión** — Email y contraseña. Si las credenciales son válidas, abre sesión: el administrador va al dashboard y el cliente a su panel.
- **RF-06 Cierre de sesión** — Destruye la sesión y vuelve al inicio.
- **RF-07 Cambio de contraseña** — Pide la contraseña actual, la nueva y su confirmación.
- **RF-08 Panel del cliente** — Dos pestañas:
  - *Perfil*: nombre, email y teléfono.
  - *Mis reservas*: sus citas con fecha y hora, servicio, precio, estado y notas.

### 4.3 Módulo de reservas

- **RF-09 Consultar disponibilidad** — Para una fecha y una lista de servicios devuelve las franjas de 30 minutos e indica si cada una está disponible, ocupada, pasada o si no cabe el tiempo solicitado.
- **RF-10 Crear reserva** — El cliente elige uno o varios servicios activos, fecha, hora de inicio y notas opcionales. El sistema calcula la duración y el precio totales, valida la disponibilidad y crea **una cita por servicio**, consecutiva, con estado `Programada`. Al terminar redirige a "Mis reservas".
- **RF-11 Listar mis reservas** — Las citas del cliente que no estén canceladas, de la más reciente a la más antigua.
- **RF-12 Reprogramar reserva** — Cambia fecha/hora, servicio y notas de una cita propia, solo si está `Programada` y la nueva franja está disponible. Actualiza el precio al precio actual del servicio.
- **RF-13 Cancelar reserva** — Cambia el estado de una cita propia a `Cancelada`, solo si estaba `Programada`.

### 4.4 Módulo de administración

- **RF-14 Dashboard con indicadores** — Filtro por rango: hoy, semana, mes (por defecto) o personalizado. Muestra:
  - total de reservas;
  - citas programadas (estado vacío o `Programada`);
  - citas atendidas;
  - citas canceladas;
  - tasa de cancelación (%).
- **RF-15 Gráficos** — Reservas por día y top de servicios más reservados (hasta 6 en el dashboard, 5 en los datos en vivo).
- **RF-16 Calendario y próximas 24 horas** — Calendario mensual con las citas del mes (servicio, cliente y estado) y listado de las próximas citas en las siguientes 24 horas (máximo 12).
- **RF-17 Gestionar reservas** — Listado de todas las citas con búsqueda por cliente, servicio o notas y filtro por estado. **No** existe acción para cambiar el estado de una cita.
- **RF-18 Gestionar servicios** — Listar todas las especialidades (activas e inactivas), crear, editar (nombre, descripción, precio, imagen, categoría, activo) y activar/desactivar. No se puede eliminar.
- **RF-19 Exportar reservas a PDF** — PDF con el resumen del rango (total, programadas, atendidas, canceladas, importe total `S/`) y una tabla con fecha, cliente, servicio, precio, estado y notas.

## 5. Reglas de negocio detectadas

- **RN-01 Horario y franjas** — Solo se puede reservar dentro de 07:00–12:00 o 14:00–19:00, sin pasar de un bloque a otro ni al día siguiente. Las franjas se ofrecen cada 30 minutos.
- **RN-02 Antelación** — No se puede reservar ni reprogramar en una fecha u hora pasada.
- **RN-03 Disponibilidad** — Como máximo una cita simultánea por franja. Una franja está ocupada si se solapa con cualquier cita no cancelada; la duración del solapamiento se toma del servicio actual de esa cita (45 minutos si es inválida).
- **RN-04 Multiservicio** — Al reservar varios servicios se crea una cita por servicio, una detrás de otra, con la duración de cada uno. El precio total es la suma de los precios.
- **RN-05 Precio histórico** — Cada cita guarda el precio del servicio en el momento de reservar. Al reprogramar se actualiza al precio vigente del servicio.
- **RN-06 Estados** — `Programada` (por defecto), `Cancelada` y `Atendida`. Solo las citas `Programada` se pueden reprogramar o cancelar. En la práctica `Atendida` no se asigna desde ninguna pantalla.
- **RN-07 Propiedad** — Un cliente solo puede ver, reprogramar y cancelar sus propias citas (identificadas por su `ClientId`).
- **RN-08 Servicios activos** — Los servicios inactivos no aparecen en el catálogo, no se pueden reservar y no aceptan reprogramaciones; el administrador sí los ve y puede reactivarlos.
- **RN-09 Categorías** — Un servicio puede no tener categoría. No hay pantalla para gestionar categorías (solo se cargan desde la base de datos).
- **RN-10 Cuenta y cliente** — Cada usuario cliente está vinculado a un registro `Client`. Sin `Client` asociado no se puede reservar.
- **RN-11 Administrador** — Se considera administrador si el rol es `admin`/`administrador` **o** si el email es uno de los dos emails fijos escritos en el código.

## 6. Modelo de datos (monolito original)

```mermaid
erDiagram
    CATEGORIES ||--o{ SERVICES : "clasifica (opcional)"
    CLIENTS ||--o{ APPOINTMENTS : "reserva"
    SERVICES ||--o{ APPOINTMENTS : "se reserva en"
    CLIENTS ||--o| USERS : "tiene cuenta (opcional)"

    CATEGORIES {
        int Id PK
        string Name
        string Description
        string ImageUrl
        bool IsActive
    }
    SERVICES {
        int id PK
        string name
        string description
        decimal price
        int duration_minutes
        string image_url
        bool is_active
        int category_id FK "nullable"
    }
    CLIENTS {
        int id PK
        string full_name
        string phone
        string email
        datetime created_at
    }
    USERS {
        int id PK
        string full_name
        string email
        string password_hash
        string role
        bool is_active
        datetime created_at
        int client_id FK "nullable"
    }
    APPOINTMENTS {
        int id PK
        int client_id FK
        int service_id FK
        datetime datetime_start
        decimal service_price
        string status
        string notes
        datetime created_at
    }
```

## 7. Limitaciones y deuda detectada en el monolito original

| Área | Situación en el monolito original | Consecuencia |
|---|---|---|
| Estados de cita | `Atendida` existe pero ninguna pantalla permite asignarlo. El admin solo consulta y exporta. | Los indicadores de "atendidas" quedan siempre a cero salvo edición manual en base de datos. |
| Duración del servicio | El formulario de admin no incluye la duración; al crear siempre queda en 45 minutos. | El negocio no puede ajustar servicios de otra duración desde la aplicación. |
| Categorías | No hay gestión desde el panel. | Dependen de la base de datos. |
| Recuperación de acceso | No hay "olvidé mi contraseña" ni verificación de email. | Un cliente que olvida su contraseña necesita intervención manual. |
| Notificaciones | No hay emails ni recordatorios. | La confirmación depende de la coordinación manual. |
| Seguridad | Sesión propia, contraseñas con SHA-256 sin sal, bloqueo de admin por emails fijos, sin límite de intentos, email sin índice único. | Riesgo alto y difícil de defender en una revisión técnica. |
| Consistencia | La disponibilidad se calcula con la duración actual del servicio; no hay bloqueo ante dos reservas simultáneas. | Cambiar la duración de un servicio altera citas pasadas y podría haber dobles reservas. |
| Rendimiento | El panel del cliente carga todas las citas y filtra en memoria; imágenes de la web muy pesadas. | Escala mal con el volumen y la web carga lenta. |
| Calidad | Sin tests, sin CI, dependencias sin usar, lógica repartida en controladores grandes. | Cada cambio es arriesgado. |

## 8. Decisiones pendientes para definir la nueva implementación

Las preguntas concretas están en [`02-preguntas-para-tobe.md`](02-preguntas-para-tobe.md). En resumen, hay que decidir:

1. Alcance: ¿se conserva todo lo del monolito original?, ¿algo nuevo es imprescindible?
2. Agenda: ¿una sede y una agenda única o varios profesionales/sedes?
3. Contenido público: ¿qué páginas entran en la nueva implementación?
4. Cuentas: registro abierto, verificación de email, recuperación de contraseña, gestión de usuarios.
5. Reservas: confirmación, estados y transiciones, límites para cancelar/reprogramar, reservas conjuntas.
6. Indicadores y reportes: qué necesita realmente el negocio.
7. Datos de ejemplo y cuentas demo para la versión pública.
