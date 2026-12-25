# Cuestionario para definir el alcance de la nueva implementación (TO-BE)

> **Documento histórico.** Las preguntas fueron respondidas y las decisiones quedaron recogidas en [`03-especificacion-tobe.md`](03-especificacion-tobe.md). Se conserva este cuestionario como registro del proceso de análisis.

Responde en el chat con el número de cada pregunta (con una frase basta). Si alguna no la tienes clara, dilo y te propongo yo una opción razonada para que la valides.

## A. Alcance general

1. ¿La nueva implementación debe cubrir todo lo que hace el monolito original (catálogo, cuentas, reservas, panel admin y PDF) o hay algo que quieras dejar fuera? ¿Hay algo nuevo que sea imprescindible?
2. ¿Se mantiene **una única sede y una única agenda** (una cita a la vez para toda la clínica), o quieres poder separar agendas por profesional o por sede? *Propuesta: mantener una sola agenda en la nueva implementación.*

## B. Contenido público

3. Además del catálogo de servicios, ¿entran la página de inicio y la de "Nosotros" (contenido estático y fotos)? *Propuesta: sí, reutilizando textos e imágenes optimizadas del monolito original.*
4. ¿Las **categorías** de servicios se gestionan desde el panel de administración o basta con las que se carguen en los datos de ejemplo? *Propuesta: gestión desde el panel solo si lo necesitas; para la nueva implementación basta con seed y filtro por categoría.*

## C. Cuentas y seguridad

5. ¿El registro de clientes es abierto para cualquiera? ¿Hace falta **verificar el email**? *Propuesta: registro abierto, sin verificación de email en la nueva implementación.*
6. ¿Hace falta **recuperar la contraseña** ("olvidé mi contraseña")? *Propuesta: dejarlo para una iteración posterior; en la nueva implementación el admin puede restablecerla o no se incluye.*
7. ¿El administrador necesita **gestionar usuarios** (listarlos, desactivarlos, cambiar roles)? ¿O basta con el admin de seed? *Propuesta: mínimo un admin de seed y, si acaso, listado/desactivación simple.*

## D. Reservas

8. Cuando un cliente reserva, ¿la cita nace `Programada` directamente o necesita **confirmación del administrador**? *Propuesta: nace `Programada`.*
9. ¿Qué estados debe haber y quién puede cambiarlos? *Propuesta: `Programada`, `Atendida` y `Cancelada`; el cliente solo cancela sus citas `Programada`; el admin puede marcar `Atendida` o `Cancelada`.*
10. ¿Hasta cuándo puede el cliente **cancelar o reprogramar**? ¿Sin límite (como en el monolito original) o, por ejemplo, hasta 24 horas antes? *Propuesta: sin límite en la nueva implementación, para que probar la demo sea fácil.*
11. Si un cliente reserva **varios servicios seguidos**, ¿deben cancelarse o reprogramarse juntos o por separado? *Propuesta: como en el monolito original, una cita por servicio; se cancelan/reprograman por separado (más simple de entender y de modelar).*
12. ¿La agenda funciona también sábados, domingos o festivos? *Propuesta: igual que en el monolito original, cualquier día de la semana en horario 07:00–12:00 y 14:00–19:00.*
13. ¿Se necesitan **notificaciones** (email o WhatsApp) en la nueva implementación? *Propuesta: fuera del alcance inicial; se puede añadir después.*

## E. Panel de administración

14. ¿Los indicadores del monolito original te sirven tal cual (total, programadas, atendidas, canceladas, tasa de cancelación, reservas por día, top de servicios, próximas 24 horas) o quieres añadir/quitar alguno? ¿Los rangos hoy / semana / mes / personalizado siguen siendo suficiente?
15. ¿La exportación a PDF debe incluir lo mismo que el monolito original (resumen + tabla de reservas)? ¿Se necesita también Excel/CSV? *Propuesta: solo PDF con lo mismo que el monolito original.*

## F. Datos y despliegue

16. Para los datos de ejemplo, ¿reutilizamos los **servicios reales** del monolito original (nombres, precios e imágenes) con clientes y citas ficticias? *Propuesta: sí, para que el dashboard se vea realista.*
17. ¿Quieres que la demo pública tenga **cuentas accesibles** para probar (por ejemplo, un cliente demo y un admin demo)? *Propuesta: sí: `cliente@demo.com` y `admin@demo.com`, con contraseñas de demo visibles en el README.*
