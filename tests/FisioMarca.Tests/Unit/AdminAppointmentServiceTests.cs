using FisioMarca.Application.Admin;
using FisioMarca.Application.Bookings;
using FisioMarca.Domain;

namespace FisioMarca.Tests.Unit;

public class AdminAppointmentServiceTests
{
    // 10:00 en Lima (UTC-5) del lunes 1 de marzo de 2027.
    private static readonly DateTime NowUtc = new(2027, 3, 1, 15, 0, 0, DateTimeKind.Utc);

    [Fact]
    public async Task Search_DefaultsToCurrentMonth_AndComputesAdminFlags()
    {
        var repo = new FakeAdminAppointmentRepository();
        repo.Records.Add(Record(1, AppointmentStatus.Programada, new DateTime(2027, 3, 1, 14, 0, 0, DateTimeKind.Utc))); // ya empezó
        repo.Records.Add(Record(2, AppointmentStatus.Programada, new DateTime(2027, 3, 1, 16, 0, 0, DateTimeKind.Utc))); // futuro
        repo.Records.Add(Record(3, AppointmentStatus.Atendida, new DateTime(2027, 3, 1, 13, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var result = await service.SearchAsync(null, null, null, null, null, null, null);

        Assert.True(result.Succeeded);
        var list = result.Value!;
        Assert.Equal("2027-03-01", list.From);
        Assert.Equal("2027-03-31", list.To);
        Assert.Equal(new DateTime(2027, 3, 1, 5, 0, 0, DateTimeKind.Utc), repo.CapturedCriteria!.StartUtc);
        Assert.Equal(new DateTime(2027, 4, 1, 5, 0, 0, DateTimeKind.Utc), repo.CapturedCriteria.EndUtc);
        Assert.Equal(3, list.Appointments.Count);
        var started = Assert.Single(list.Appointments, item => item.Id == 1);
        Assert.True(started.CanAttend);
        Assert.True(started.CanCancel);
        Assert.False(list.Appointments.Single(item => item.Id == 2).CanAttend);
        var attended = list.Appointments.Single(item => item.Id == 3);
        Assert.False(attended.CanCancel);
        Assert.False(attended.CanAttend);
    }

    [Fact]
    public async Task Search_PassesNormalizedFilters_AndRejectsInvalidInput()
    {
        var repo = new FakeAdminAppointmentRepository();
        var service = CreateService(repo);

        var ok = await service.SearchAsync("2027-03-01", "2027-03-02", "Programada", "  lumbalgia  ", 4, null, null);
        Assert.True(ok.Succeeded);
        Assert.Equal(AppointmentStatus.Programada, repo.CapturedCriteria!.Status);
        Assert.Equal("lumbalgia", repo.CapturedCriteria.Search);
        Assert.Equal(4, repo.CapturedCriteria.ServiceId);

        Assert.Equal(BookingError.Validation, (await service.SearchAsync("2027-03-02", "2027-03-01", null, null, null, null, null)).ErrorType);
        Assert.Equal(BookingError.Validation, (await service.SearchAsync("2027-03-01", null, null, null, null, null, null)).ErrorType);
        Assert.Equal(BookingError.Validation, (await service.SearchAsync("2027-03-01", "2027-03-02", "Pendiente", null, null, null, null)).ErrorType);
        Assert.Equal(BookingError.Validation, (await service.SearchAsync("2027-03-01", "2027-03-02", null, null, 0, null, null)).ErrorType);
    }

    [Fact]
    public async Task Search_Paginates_ClampsOutOfRangePage_AndValidatesPageSize()
    {
        var repo = new FakeAdminAppointmentRepository();
        for (var day = 1; day <= 12; day++)
        {
            repo.Records.Add(Record(day, AppointmentStatus.Programada, new DateTime(2027, 3, day, 13, 0, 0, DateTimeKind.Utc)));
        }
        var service = CreateService(repo);

        var page1 = await service.SearchAsync("2027-03-01", "2027-03-31", null, null, null, 1, 5);
        Assert.True(page1.Succeeded);
        Assert.Equal(5, page1.Value!.Appointments.Count);
        Assert.Equal(12, page1.Value.TotalItems);
        Assert.Equal(3, page1.Value.TotalPages);
        Assert.Equal(1, page1.Value.Page);

        var page2 = await service.SearchAsync("2027-03-01", "2027-03-31", null, null, null, 2, 5);
        Assert.Equal([7, 6, 5, 4, 3], page2.Value!.Appointments.Select(item => item.Id));

        // Una página fuera de rango se ajusta a la última disponible.
        var clamped = await service.SearchAsync("2027-03-01", "2027-03-31", null, null, null, 99, 5);
        Assert.Equal(3, clamped.Value!.Page);
        Assert.Equal([2, 1], clamped.Value.Appointments.Select(item => item.Id));

        var empty = await service.SearchAsync("2027-03-01", "2027-03-31", null, "no-existe", null, 1, 5);
        Assert.Equal(0, empty.Value!.TotalItems);
        Assert.Equal(0, empty.Value.TotalPages);
        Assert.Empty(empty.Value.Appointments);

        Assert.Equal(BookingError.Validation, (await service.SearchAsync(null, null, null, null, null, 0, 5)).ErrorType);
        Assert.Equal(BookingError.Validation, (await service.SearchAsync(null, null, null, null, null, 1, 0)).ErrorType);
        Assert.Equal(BookingError.Validation, (await service.SearchAsync(null, null, null, null, null, 1, 51)).ErrorType);

        // La exportación ignora la paginación y devuelve todas las filas filtradas.
        var export = await service.GetExportAsync("2027-03-01", "2027-03-31", null, null, null);
        Assert.Equal(12, export.Value!.Rows.Count);
    }

    [Fact]
    public async Task Export_ComputesSummary_OnlyAttendedRevenue_AndLimaFormattedRows()
    {
        var repo = new FakeAdminAppointmentRepository();
        repo.Records.Add(Record(1, AppointmentStatus.Atendida, new DateTime(2027, 3, 1, 13, 0, 0, DateTimeKind.Utc), price: 65m));
        repo.Records.Add(Record(2, AppointmentStatus.Atendida, new DateTime(2027, 3, 2, 14, 0, 0, DateTimeKind.Utc), price: 100m));
        repo.Records.Add(Record(3, AppointmentStatus.Cancelada, new DateTime(2027, 3, 2, 15, 0, 0, DateTimeKind.Utc), price: 50m));
        repo.Records.Add(Record(4, AppointmentStatus.Programada, new DateTime(2027, 3, 2, 16, 0, 0, DateTimeKind.Utc), price: 70m));
        var service = CreateService(repo);

        var result = await service.GetExportAsync("2027-03-01", "2027-03-02", null, "qa", null);

        Assert.True(result.Succeeded);
        var export = result.Value!;
        Assert.Equal(4, export.Total);
        Assert.Equal(2, export.Attended);
        Assert.Equal(1, export.Cancelled);
        Assert.Equal(1, export.Scheduled);
        Assert.Equal("25 %", export.CancellationRate);
        Assert.Equal("S/ 165", export.Revenue);
        Assert.Contains("Rango: 2027-03-01 al 2027-03-02", export.FiltersSummary);
        Assert.Contains("Búsqueda: \"qa\"", export.FiltersSummary);
        var first = export.Rows.Single(row => row.Date == "01/03/2027");
        Assert.Equal("08:00 - 08:45", first.TimeRange); // UTC 13:00 = Lima 08:00
        Assert.Equal("S/ 65", first.Price);
        Assert.Equal("S/ 0", export.Collected);
    }

    [Fact]
    public async Task Export_CollectedSumsApprovedPaymentsOncePerOrder_NetOfRefunds()
    {
        var repo = new FakeAdminAppointmentRepository();
        // Reserva múltiple de 65 + 60 cobrada en una sola orden aprobada: suma 125 una vez.
        repo.Records.Add(Record(1, AppointmentStatus.Programada, new DateTime(2027, 3, 2, 13, 0, 0, DateTimeKind.Utc),
            price: 65m, paymentReference: "FM-1", paymentStatus: PaymentStatus.Aprobado, paymentAmount: 125m));
        repo.Records.Add(Record(2, AppointmentStatus.Programada, new DateTime(2027, 3, 2, 13, 45, 0, DateTimeKind.Utc),
            price: 60m, paymentReference: "FM-1", paymentStatus: PaymentStatus.Aprobado, paymentAmount: 125m));
        // Orden con reembolso parcial de 40 sobre 100: neto 60.
        repo.Records.Add(Record(3, AppointmentStatus.Programada, new DateTime(2027, 3, 3, 13, 0, 0, DateTimeKind.Utc),
            price: 100m, paymentReference: "FM-2", paymentStatus: PaymentStatus.ReembolsoParcial, paymentAmount: 100m, refundedAmount: 40m));
        // Orden reembolsada por completo: no suma.
        repo.Records.Add(Record(4, AppointmentStatus.Cancelada, new DateTime(2027, 3, 3, 14, 0, 0, DateTimeKind.Utc),
            price: 70m, paymentReference: "FM-3", paymentStatus: PaymentStatus.Reembolsado, paymentAmount: 70m, refundedAmount: 70m));
        // Cita antigua sin orden de pago: no suma.
        repo.Records.Add(Record(5, AppointmentStatus.Atendida, new DateTime(2027, 3, 3, 15, 0, 0, DateTimeKind.Utc), price: 50m));
        var service = CreateService(repo);

        var result = await service.GetExportAsync("2027-03-01", "2027-03-31", null, null, null);

        Assert.True(result.Succeeded);
        Assert.Equal("S/ 185", result.Value!.Collected);
        Assert.Equal("S/ 50", result.Value.Revenue);
    }

    private static AdminAppointmentService CreateService(FakeAdminAppointmentRepository repo) =>
        new(repo, new FakeTimeProvider(NowUtc), new BookingOptions());

    private static AdminAppointmentRecord Record(
        int id,
        AppointmentStatus status,
        DateTime startUtc,
        decimal price = 65m,
        string? paymentReference = null,
        PaymentStatus? paymentStatus = null,
        decimal paymentAmount = 0m,
        decimal refundedAmount = 0m) =>
        new(id, "client-1", "Cliente QA", "cliente@qa.com", "999888777", 1, "Cervicalgia", price,
            startUtc, startUtc.AddMinutes(45), status, null, NowUtc,
            paymentReference, paymentStatus, paymentAmount, refundedAmount);

    private sealed class FakeTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTime utcNow)
        {
            _utcNow = new DateTimeOffset(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc));
        }

        public override DateTimeOffset GetUtcNow() => _utcNow;
    }

    private sealed class FakeAdminAppointmentRepository : IAdminAppointmentRepository
    {
        public List<AdminAppointmentRecord> Records { get; } = [];

        public AdminAppointmentCriteria? CapturedCriteria { get; private set; }

        public Task<int> CountAsync(AdminAppointmentCriteria criteria, CancellationToken cancellationToken)
        {
            CapturedCriteria = criteria;
            return Task.FromResult(Filter(criteria).Count());
        }

        public Task<IReadOnlyList<AdminAppointmentRecord>> SearchAsync(
            AdminAppointmentCriteria criteria,
            int? skip,
            int? take,
            CancellationToken cancellationToken)
        {
            CapturedCriteria = criteria;
            IEnumerable<AdminAppointmentRecord> query = Filter(criteria)
                .OrderByDescending(record => record.StartUtc)
                .ThenByDescending(record => record.Id);
            if (skip is not null) query = query.Skip(skip.Value);
            if (take is not null) query = query.Take(take.Value);
            return Task.FromResult<IReadOnlyList<AdminAppointmentRecord>>(query.ToList());
        }

        private IEnumerable<AdminAppointmentRecord> Filter(AdminAppointmentCriteria criteria) =>
            Records.Where(record =>
                (criteria.StartUtc is null || record.StartUtc >= criteria.StartUtc) &&
                (criteria.EndUtc is null || record.StartUtc < criteria.EndUtc) &&
                (criteria.Status is null || record.Status == criteria.Status) &&
                (criteria.ServiceId is null || record.ServiceId == criteria.ServiceId) &&
                (criteria.Search is null ||
                 record.ClientName.Contains(criteria.Search, StringComparison.OrdinalIgnoreCase) ||
                 record.ServiceName.Contains(criteria.Search, StringComparison.OrdinalIgnoreCase)));
    }
}
