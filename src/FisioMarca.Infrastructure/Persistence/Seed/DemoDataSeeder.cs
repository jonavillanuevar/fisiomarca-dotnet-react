using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence.Seed;

/// <summary>
/// Semilla idempotente de clientes ficticios y citas de ejemplo para que el dashboard tenga
/// datos representativos: citas pasadas (Atendida y Cancelada) repartidas en meses y citas
/// próximas (Programada) en los siguientes días hábiles. No pisa citas ni usuarios existentes.
/// </summary>
public static class DemoDataSeeder
{
    private const string DemoPassword = "Cliente1234";

    private static readonly (string Email, string FullName, string Phone)[] DemoClients =
    [
        ("lucia.ramirez@demo.com", "Lucía Ramírez Torres", "987654321"),
        ("jorge.mendoza@demo.com", "Jorge Mendoza Salazar", "912345678"),
        ("valeria.castro@demo.com", "Valeria Castro Núñez", "998877665"),
        ("andres.paredes@demo.com", "Andrés Paredes Ríos", "955443322"),
        ("camila.flores@demo.com", "Camila Flores Vega", "934567890"),
        ("diego.huaman@demo.com", "Diego Huamán Ortiz", "966554433"),
        // Clientes adicionales para que el listado del panel tenga varias páginas en la demo.
        ("sofia.chavez@demo.com", "Sofía Chávez Paredes", "971234560"),
        ("mateo.salazar@demo.com", "Mateo Salazar Quispe", "962345671"),
        ("isabella.rojas@demo.com", "Isabella Rojas Delgado", "953456782"),
        ("sebastian.torres@demo.com", "Sebastián Torres Aguilar", "944567893"),
        ("renata.vargas@demo.com", "Renata Vargas Cárdenas", "935678904"),
        ("gabriel.sanchez@demo.com", "Gabriel Sánchez Peña", "926789015"),
        ("daniela.ortiz@demo.com", "Daniela Ortiz Campos", "917890126"),
        ("nicolas.herrera@demo.com", "Nicolás Herrera Lozano", "908901237")
    ];

    public static async Task SeedAsync(
        FisioMarcaDbContext dbContext,
        UserManager<AppUser> userManager,
        TimeProvider timeProvider,
        CancellationToken cancellationToken = default)
    {
        var clients = new List<AppUser>();
        foreach (var (email, fullName, phone) in DemoClients)
        {
            var user = await userManager.FindByEmailAsync(email);
            if (user is null)
            {
                user = await CreateClientAsync(userManager, email, fullName, phone);
            }

            clients.Add(user);
        }

        var demoUserIds = clients.Select(client => client.Id).ToList();
        if (await dbContext.Appointments.AnyAsync(
                appointment => demoUserIds.Contains(appointment.UserId),
                cancellationToken))
        {
            return;
        }

        var services = await dbContext.Services
            .AsNoTracking()
            .Where(service => service.IsActive)
            .OrderBy(service => service.Id)
            .ToListAsync(cancellationToken);
        if (services.Count == 0)
        {
            return;
        }

        var holidays = (await dbContext.Holidays
            .AsNoTracking()
            .Select(holiday => holiday.Date)
            .ToListAsync(cancellationToken)).ToHashSet();

        var timeZone = ResolveLimaTimeZone();
        var nowUtc = timeProvider.GetUtcNow().UtcDateTime;
        var todayLima = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(nowUtc, timeZone));

        var pastStart = todayLima.AddMonths(-4);
        var futureEnd = todayLima.AddDays(10);

        var occupied = (await dbContext.Appointments
                .AsNoTracking()
                .Where(appointment =>
                    appointment.Status != AppointmentStatus.Cancelada &&
                    appointment.StartUtc >= ToUtc(pastStart, TimeOnly.MinValue, timeZone) &&
                    appointment.StartUtc < ToUtc(futureEnd.AddDays(1), TimeOnly.MinValue, timeZone))
                .Select(appointment => new { appointment.StartUtc, appointment.EndUtc })
                .ToListAsync(cancellationToken))
            .Select(item => (item.StartUtc, item.EndUtc))
            .ToList();

        var candidateTimes = BookingRules.GetCandidateStartTimes();
        var created = new List<Appointment>();
        var sequence = 0;

        // Citas pasadas: Atendida en su mayoría y algunas Cancelada, repartidas en 4 meses.
        for (var date = pastStart; date < todayLima; date = date.AddDays(1))
        {
            if (!IsBusinessDay(date, holidays))
            {
                continue;
            }

            var dayIndex = date.DayNumber - pastStart.DayNumber;
            var count = dayIndex % 4; // 0 a 3 citas por día
            for (var i = 0; i < count; i++)
            {
                var time = candidateTimes[(dayIndex * 5 + i * 5) % candidateTimes.Count];
                AddIfFree(date, time, timeZone, nowUtc, occupied, services, clients, sequence, created);
                sequence++;
            }
        }

        // Hoy (si es día hábil): citas ya pasadas como Atendida y futuras como Programada.
        if (IsBusinessDay(todayLima, holidays))
        {
            var todayIndex = todayLima.DayNumber;
            for (var i = 0; i < candidateTimes.Count; i += 2)
            {
                var time = candidateTimes[(i + todayIndex) % candidateTimes.Count];
                AddIfFree(todayLima, time, timeZone, nowUtc, occupied, services, clients, sequence, created);
                sequence++;
            }
        }

        // Próximos días hábiles: citas Programada.
        for (var date = todayLima.AddDays(1); date <= futureEnd; date = date.AddDays(1))
        {
            if (!IsBusinessDay(date, holidays))
            {
                continue;
            }

            var dayIndex = date.DayNumber - todayLima.DayNumber;
            var count = 3 + dayIndex % 2; // 3 o 4 citas por día (más de 10 Programada para paginar)
            for (var i = 0; i < count; i++)
            {
                var time = candidateTimes[(dayIndex * 7 + i * 6) % candidateTimes.Count];
                AddIfFree(date, time, timeZone, nowUtc, occupied, services, clients, sequence, created);
                sequence++;
            }
        }

        if (created.Count == 0)
        {
            return;
        }

        dbContext.Appointments.AddRange(created);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private static void AddIfFree(
        DateOnly date,
        TimeOnly time,
        TimeZoneInfo timeZone,
        DateTime nowUtc,
        List<(DateTime StartUtc, DateTime EndUtc)> occupied,
        IReadOnlyList<Service> services,
        IReadOnlyList<AppUser> clients,
        int sequence,
        List<Appointment> created)
    {
        var startUtc = ToUtc(date, time, timeZone);
        var endUtc = startUtc.AddMinutes(BookingRules.AppointmentDurationMinutes);

        if (occupied.Any(slot => slot.StartUtc < endUtc && slot.EndUtc > startUtc))
        {
            return;
        }

        var status = startUtc > nowUtc
            ? AppointmentStatus.Programada
            : sequence % 5 == 0
                ? AppointmentStatus.Cancelada
                : AppointmentStatus.Atendida;

        var service = services[sequence % services.Count];
        var client = clients[sequence % clients.Count];
        var createdAtUtc = DateTime.SpecifyKind(startUtc.AddDays(-2), DateTimeKind.Utc);
        var reference = $"DEMO-{sequence:D4}-{startUtc:yyyyMMddHHmm}";

        // Cada cita semilla tiene una orden de pago coherente con su estado:
        // Atendida/Programada => cobrada (Aprobado); Cancelada => cobrada y reembolsada.
        // El proveedor "Demo" nunca llama a Mercado Pago: las devoluciones son solo locales.
        var order = new PaymentOrder
        {
            Reference = reference,
            UserId = client.Id,
            Provider = "Demo",
            Amount = service.Price,
            Status = status == AppointmentStatus.Cancelada ? PaymentStatus.Reembolsado : PaymentStatus.Aprobado,
            ProviderPaymentId = status == AppointmentStatus.Cancelada ? null : $"DEMOPAY-{sequence:D4}",
            PayerEmail = client.Email,
            StatusDetail = status == AppointmentStatus.Cancelada ? "refunded" : "accredited",
            IdempotencyKey = $"demo-{reference}",
            CreatedAtUtc = createdAtUtc,
            ExpiresAtUtc = createdAtUtc.AddMinutes(PaymentRules.HoldMinutes),
            LastSyncedAtUtc = DateTime.SpecifyKind(startUtc, DateTimeKind.Utc),
            PaidAtUtc = createdAtUtc,
            RefundedAmount = status == AppointmentStatus.Cancelada ? service.Price : 0m
        };
        if (status == AppointmentStatus.Cancelada)
        {
            order.Refunds.Add(new PaymentRefund
            {
                Amount = service.Price,
                Reason = PaymentRules.ClientCancellationReason,
                IdempotencyKey = $"demo-refund-{reference}",
                CreatedAtUtc = DateTime.SpecifyKind(startUtc.AddDays(-1), DateTimeKind.Utc)
            });
        }

        created.Add(new Appointment
        {
            UserId = client.Id,
            ServiceId = service.Id,
            ServiceName = service.Name,
            ServicePrice = service.Price,
            StartUtc = startUtc,
            EndUtc = endUtc,
            Status = status,
            Notes = sequence % 3 == 0 ? "Cita de ejemplo" : null,
            CreatedAtUtc = createdAtUtc,
            PaymentOrder = order
        });
        occupied.Add((startUtc, endUtc));
    }

    private static async Task<AppUser> CreateClientAsync(
        UserManager<AppUser> userManager,
        string email,
        string fullName,
        string phone)
    {
        var user = new AppUser
        {
            UserName = email,
            Email = email,
            FullName = fullName,
            PhoneNumber = phone,
            EmailConfirmed = true
        };

        var createResult = await userManager.CreateAsync(user, DemoPassword);
        if (!createResult.Succeeded)
        {
            throw new InvalidOperationException(
                $"No se pudo crear el cliente semilla {email}: " +
                string.Join(", ", createResult.Errors.Select(error => error.Code)));
        }

        var roleResult = await userManager.AddToRoleAsync(user, AppRoles.Cliente);
        if (!roleResult.Succeeded)
        {
            throw new InvalidOperationException(
                $"No se pudo asignar el rol Cliente al usuario semilla {email}: " +
                string.Join(", ", roleResult.Errors.Select(error => error.Code)));
        }

        return user;
    }

    private static bool IsBusinessDay(DateOnly date, HashSet<DateOnly> holidays) =>
        BookingRules.IsWeekday(date) && !holidays.Contains(date);

    private static DateTime ToUtc(DateOnly date, TimeOnly time, TimeZoneInfo timeZone)
    {
        var local = DateTime.SpecifyKind(date.ToDateTime(time), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, timeZone);
    }

    private static TimeZoneInfo ResolveLimaTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Lima");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.Utc;
        }
    }
}
