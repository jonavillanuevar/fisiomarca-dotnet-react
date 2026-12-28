using FisioMarca.Application.Admin;
using FisioMarca.Application.Bookings;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Tests.Unit;

public class DashboardServiceTests
{
    // 10:00 en Lima (UTC-5) del domingo 10 de enero de 2027.
    private static readonly DateTime NowUtc = new(2027, 1, 10, 15, 0, 0, DateTimeKind.Utc);

    [Fact]
    public async Task GetDashboard_ComputesRevenueOnlyFromAttended_AndCancellationRate()
    {
        var repo = new FakeDashboardRepository();
        // Rango de ejemplo: 3 y 4 de febrero de 2027 (miércoles y jueves) en Lima.
        repo.RangeAppointments.AddRange(
        [
            NewAppointment(1, 10, "Cervicalgia", 65m, AppointmentStatus.Atendida, new DateTime(2027, 2, 3, 13, 0, 0, DateTimeKind.Utc)),
            NewAppointment(2, 20, "Lumbalgia", 70m, AppointmentStatus.Atendida, new DateTime(2027, 2, 3, 14, 0, 0, DateTimeKind.Utc)),
            NewAppointment(3, 10, "Cervicalgia", 80m, AppointmentStatus.Atendida, new DateTime(2027, 2, 4, 13, 0, 0, DateTimeKind.Utc)),
            NewAppointment(4, 40, "Masaje relajante", 70m, AppointmentStatus.Cancelada, new DateTime(2027, 2, 4, 14, 0, 0, DateTimeKind.Utc)),
            NewAppointment(5, 50, "Vendaje neuromuscular", 50m, AppointmentStatus.Programada, new DateTime(2027, 2, 4, 15, 0, 0, DateTimeKind.Utc))
        ]);
        var service = CreateService(repo);

        var result = await service.GetDashboardAsync("2027-02-03", "2027-02-04", "2027-02");

        Assert.True(result.Succeeded);
        var dashboard = result.Value!;
        Assert.Equal("2027-02-03", dashboard.From);
        Assert.Equal("2027-02-04", dashboard.To);
        Assert.Equal("2027-02", dashboard.CalendarMonth);
        Assert.Equal(5, dashboard.Summary.TotalAppointments);
        Assert.Equal(1, dashboard.Summary.Scheduled);
        Assert.Equal(3, dashboard.Summary.Attended);
        Assert.Equal(1, dashboard.Summary.Cancelled);
        Assert.Equal(20m, dashboard.Summary.CancellationRate);
        Assert.Equal(215m, dashboard.Summary.Revenue);

        Assert.Collection(
            dashboard.BookingsByDay,
            day =>
            {
                Assert.Equal("2027-02-03", day.Date);
                Assert.Equal(2, day.Total);
                Assert.Equal(2, day.Attended);
            },
            day =>
            {
                Assert.Equal("2027-02-04", day.Date);
                Assert.Equal(1, day.Attended);
                Assert.Equal(1, day.Cancelled);
                Assert.Equal(1, day.Scheduled);
            });

        Assert.Equal("Cervicalgia", dashboard.TopServices[0].ServiceName);
        Assert.Equal(2, dashboard.TopServices[0].Total);
        Assert.Equal(145m, dashboard.TopServices[0].Revenue);
    }

    [Fact]
    public async Task GetDashboard_CollectedSumsApprovedPaymentsNetOfRefunds_OncePerOrder_AndKeepsRevenue()
    {
        var repo = new FakeDashboardRepository();
        // Reserva múltiple (65 + 60) pagada con una sola orden aprobada: Cobrado = 125.
        var paidOrder = NewOrder(1, "FM-A", 125m, 0m, PaymentStatus.Aprobado);
        var first = NewAppointment(1, 10, "Cervicalgia", 65m, AppointmentStatus.Programada, new DateTime(2027, 2, 3, 13, 0, 0, DateTimeKind.Utc));
        var second = NewAppointment(2, 20, "Descarga muscular", 60m, AppointmentStatus.Programada, new DateTime(2027, 2, 3, 13, 45, 0, DateTimeKind.Utc));
        first.PaymentOrder = paidOrder;
        second.PaymentOrder = paidOrder;
        repo.RangeAppointments.AddRange([first, second]);

        // Orden con reembolso parcial: 100 cobrado, 40 devuelto => 60.
        var partial = NewAppointment(3, 10, "Lumbalgia", 100m, AppointmentStatus.Programada, new DateTime(2027, 2, 4, 13, 0, 0, DateTimeKind.Utc));
        partial.PaymentOrder = NewOrder(2, "FM-B", 100m, 40m, PaymentStatus.ReembolsoParcial);
        repo.RangeAppointments.Add(partial);

        // Reembolsada por completo y cita antigua sin orden: no suman a Cobrado.
        var refunded = NewAppointment(4, 30, "Masaje", 70m, AppointmentStatus.Cancelada, new DateTime(2027, 2, 4, 14, 0, 0, DateTimeKind.Utc));
        refunded.PaymentOrder = NewOrder(3, "FM-C", 70m, 70m, PaymentStatus.Reembolsado);
        repo.RangeAppointments.Add(refunded);
        repo.RangeAppointments.Add(NewAppointment(5, 40, "Cervicalgia", 65m, AppointmentStatus.Atendida, new DateTime(2027, 2, 4, 15, 0, 0, DateTimeKind.Utc)));

        var service = CreateService(repo);

        var result = await service.GetDashboardAsync("2027-02-03", "2027-02-04", "2027-02");

        Assert.True(result.Succeeded);
        Assert.Equal(185m, result.Value!.Summary.Collected);
        // Ingresos (S/) no cambia: sigue siendo solo citas Atendida.
        Assert.Equal(65m, result.Value.Summary.Revenue);
    }

    [Fact]
    public async Task GetDashboard_WithZeroAppointments_ReturnsZeroCancellationRateAndRevenue()
    {
        var repo = new FakeDashboardRepository();
        var service = CreateService(repo);

        var result = await service.GetDashboardAsync("2030-05-06", "2030-05-10", null);

        Assert.True(result.Succeeded);
        var dashboard = result.Value!;
        Assert.Equal(0, dashboard.Summary.TotalAppointments);
        Assert.Equal(0m, dashboard.Summary.CancellationRate);
        Assert.Equal(0m, dashboard.Summary.Revenue);
        Assert.Equal(0m, dashboard.Summary.Collected);
        Assert.Empty(dashboard.BookingsByDay);
        Assert.Empty(dashboard.TopServices);
        Assert.Equal("2030-05", dashboard.CalendarMonth);
    }

    [Fact]
    public async Task GetDashboard_GroupsByLimaDate_AndKeepsCalendarIndependentFromRange()
    {
        var repo = new FakeDashboardRepository();
        // 2027-02-04 02:00 UTC son las 21:00 del 3 de febrero en Lima.
        repo.RangeAppointments.Add(
            NewAppointment(1, 10, "Cervicalgia", 65m, AppointmentStatus.Atendida, new DateTime(2027, 2, 4, 2, 0, 0, DateTimeKind.Utc)));
        repo.RangeAppointments.Add(
            NewAppointment(2, 20, "Lumbalgia", 70m, AppointmentStatus.Programada, new DateTime(2027, 4, 10, 13, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var dashboard = (await service.GetDashboardAsync("2027-02-03", "2027-02-03", "2027-04")).Value!;

        var day = Assert.Single(dashboard.BookingsByDay);
        Assert.Equal("2027-02-03", day.Date);
        Assert.Equal("2027-04", dashboard.CalendarMonth);
        var calendarDay = Assert.Single(dashboard.Calendar);
        Assert.Equal("2027-04-10", calendarDay.Date);
        Assert.Equal(1, calendarDay.Scheduled);
    }

    [Fact]
    public async Task GetDashboard_DefaultsToTodayInLima_AndValidatesInputs()
    {
        var repo = new FakeDashboardRepository();
        repo.RangeAppointments.Add(
            NewAppointment(1, 10, "Cervicalgia", 65m, AppointmentStatus.Programada, new DateTime(2027, 1, 11, 13, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var today = await service.GetDashboardAsync(null, null, null);
        Assert.True(today.Succeeded);
        // A las 10:00 UTC del 11 de enero, en Lima todavía es 10 de enero.
        Assert.Equal("2027-01-10", today.Value!.From);
        Assert.Equal("2027-01-10", today.Value.To);

        var later = await service.GetDashboardAsync("2027-01-11", null, null);
        Assert.False(later.Succeeded);
        Assert.Equal(BookingError.Validation, later.ErrorType);

        var inverted = await service.GetDashboardAsync("2027-01-12", "2027-01-11", null);
        Assert.Equal(BookingError.Validation, inverted.ErrorType);

        var badDate = await service.GetDashboardAsync("2027-13-01", "2027-13-02", null);
        Assert.Equal(BookingError.Validation, badDate.ErrorType);

        var badMonth = await service.GetDashboardAsync("2027-01-11", "2027-01-11", "2027-13");
        Assert.Equal(BookingError.Validation, badMonth.ErrorType);

        var tooLong = await service.GetDashboardAsync("2027-01-01", "2028-06-01", null);
        Assert.Equal(BookingError.Validation, tooLong.ErrorType);
    }

    [Fact]
    public async Task GetDashboard_ReturnsUpcomingNext24Hours_WithClientData()
    {
        var repo = new FakeDashboardRepository();
        repo.Upcoming.Add(new DashboardUpcomingRecord(
            7,
            "Lumbalgia",
            70m,
            NowUtc.AddHours(2),
            NowUtc.AddHours(2).AddMinutes(45),
            AppointmentStatus.Programada,
            "Ana Pérez",
            "987654321"));
        var service = CreateService(repo);

        var result = await service.GetDashboardAsync("2027-01-10", "2027-01-10", null);

        Assert.True(result.Succeeded);
        var upcoming = Assert.Single(result.Value!.UpcomingNext24Hours);
        Assert.Equal(7, upcoming.Id);
        Assert.Equal("Ana Pérez", upcoming.ClientName);
        Assert.Equal("987654321", upcoming.ClientPhone);
        Assert.Equal(DateTimeKind.Utc, upcoming.StartUtc.Kind);
        Assert.Equal("Programada", upcoming.Status);
    }

    private static DashboardService CreateService(FakeDashboardRepository repo)
    {
        return new DashboardService(repo, new FakeTimeProvider(NowUtc), new BookingOptions());
    }

    private static Appointment NewAppointment(
        int id,
        int serviceId,
        string serviceName,
        decimal price,
        AppointmentStatus status,
        DateTime startUtc)
    {
        return new Appointment
        {
            Id = id,
            UserId = "client-1",
            ServiceId = serviceId,
            ServiceName = serviceName,
            ServicePrice = price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(45),
            Status = status,
            CreatedAtUtc = NowUtc
        };
    }

    private static PaymentOrder NewOrder(
        int id,
        string reference,
        decimal amount,
        decimal refundedAmount,
        PaymentStatus status) =>
        new()
        {
            Id = id,
            Reference = reference,
            UserId = "client-1",
            Provider = "Demo",
            Amount = amount,
            RefundedAmount = refundedAmount,
            Status = status,
            IdempotencyKey = $"key-{id}",
            CreatedAtUtc = NowUtc,
            ExpiresAtUtc = NowUtc.AddMinutes(15)
        };

    private sealed class FakeTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTime utcNow)
        {
            _utcNow = new DateTimeOffset(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc));
        }

        public override DateTimeOffset GetUtcNow() => _utcNow;
    }

    private sealed class FakeDashboardRepository : IDashboardRepository
    {
        public List<Appointment> RangeAppointments { get; } = [];

        public List<DashboardUpcomingRecord> Upcoming { get; } = [];

        public Task<IReadOnlyList<Appointment>> GetByRangeAsync(
            DateTime startUtc,
            DateTime endUtc,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<Appointment> result = RangeAppointments
                .Where(appointment => appointment.StartUtc >= startUtc && appointment.StartUtc < endUtc)
                .OrderBy(appointment => appointment.StartUtc)
                .ToList();
            return Task.FromResult(result);
        }

        public Task<IReadOnlyList<DashboardUpcomingRecord>> GetUpcomingAsync(
            DateTime startUtc,
            DateTime endUtc,
            CancellationToken cancellationToken)
        {
            return Task.FromResult<IReadOnlyList<DashboardUpcomingRecord>>(Upcoming);
        }

        public Task<IReadOnlyList<DashboardAgendaRecord>> GetAgendaAsync(
            DateTime startUtc,
            DateTime endUtc,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<DashboardAgendaRecord> result = RangeAppointments
                .Where(appointment => appointment.StartUtc >= startUtc && appointment.StartUtc < endUtc)
                .OrderBy(appointment => appointment.StartUtc)
                .Select(appointment => new DashboardAgendaRecord(
                    appointment.Id,
                    appointment.ServiceName,
                    "Cliente Demo",
                    "999888777",
                    appointment.ServicePrice,
                    appointment.StartUtc,
                    appointment.EndUtc,
                    appointment.Status,
                    appointment.Notes))
                .ToList();
            return Task.FromResult(result);
        }
    }
}
