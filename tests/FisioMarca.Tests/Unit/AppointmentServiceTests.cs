using FisioMarca.Application.Bookings;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Tests.Unit;

public class AppointmentServiceTests
{
    // 10:00 en Lima (UTC-5) del lunes 4 de enero de 2027.
    private static readonly DateTime NowUtc = new(2027, 1, 4, 15, 0, 0, DateTimeKind.Utc);

    [Fact]
    public async Task CreateAsync_WithThreeServices_CreatesConsecutiveAppointmentsWithPriceSnapshot()
    {
        var repo = CreateRepository();
        var service = CreateService(repo);

        var result = await service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2, 3], "2027-01-05", "07:00", "  Lumbalgia leve  "));

        Assert.True(result.Succeeded);
        var booking = Assert.IsType<FisioMarca.Application.DTOs.BookingResultDto>(result.Value);
        Assert.Equal(3, booking.Appointments.Count);
        Assert.Equal(195m, booking.TotalPrice);
        Assert.Equal(135, booking.TotalDurationMinutes);

        Assert.Collection(
            booking.Appointments,
            first =>
            {
                Assert.Equal("Cervicalgia", first.ServiceName);
                Assert.Equal(65m, first.ServicePrice);
                Assert.Equal(new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc), first.StartUtc);
                Assert.Equal(new DateTime(2027, 1, 5, 12, 45, 0, DateTimeKind.Utc), first.EndUtc);
            },
            second =>
            {
                Assert.Equal("Descarga muscular", second.ServiceName);
                Assert.Equal(60m, second.ServicePrice);
                Assert.Equal(new DateTime(2027, 1, 5, 12, 45, 0, DateTimeKind.Utc), second.StartUtc);
                Assert.Equal(new DateTime(2027, 1, 5, 13, 30, 0, DateTimeKind.Utc), second.EndUtc);
            },
            third =>
            {
                Assert.Equal("Lumbalgia", third.ServiceName);
                Assert.Equal(70m, third.ServicePrice);
                Assert.Equal(new DateTime(2027, 1, 5, 13, 30, 0, DateTimeKind.Utc), third.StartUtc);
                Assert.Equal(new DateTime(2027, 1, 5, 14, 15, 0, DateTimeKind.Utc), third.EndUtc);
            });

        Assert.All(booking.Appointments, appointment =>
        {
            Assert.Equal("Programada", appointment.Status);
            Assert.Equal("Lumbalgia leve", appointment.Notes);
        });
        Assert.Equal(3, repo.Appointments.Count);
    }

    [Fact]
    public async Task CreateAsync_WhenMultipleAppointmentsDoNotFitInBlock_FailsAndCreatesNothing()
    {
        var repo = CreateRepository();
        var service = CreateService(repo);

        var result = await service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2], "2027-01-05", "11:00", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Empty(repo.Appointments);
    }

    [Fact]
    public async Task CreateOrAvailability_WithMoreThanThreeServices_FailsValidation()
    {
        var repo = CreateRepository();
        var service = CreateService(repo);

        var create = await service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2, 3, 4], "2027-01-05", "07:00", null));

        Assert.False(create.Succeeded);
        Assert.Equal(BookingError.Validation, create.ErrorType);
        Assert.Contains("3", create.Error);
        Assert.Empty(repo.Appointments);

        var availability = await service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1, 2, 3, 4]);
        Assert.False(availability.Succeeded);
        Assert.Equal(BookingError.Validation, availability.ErrorType);
    }

    [Fact]
    public async Task CreateAsync_WhenSlotOverlapsExistingAppointment_ReturnsConflictAndDoesNotCreate()
    {
        var repo = CreateRepository();
        repo.Appointments.Add(NewAppointment("other", 1, serviceId: 1, new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var result = await service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([2], "2027-01-05", "07:30", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Single(repo.Appointments);
    }

    [Fact]
    public async Task GetAvailabilityAsync_ReturnsSlotStatesAndClosedReasons()
    {
        var repo = CreateRepository();
        // Ocupa 07:00–07:45 (12:00–12:45 UTC).
        repo.Appointments.Add(NewAppointment("other", 1, serviceId: 1, new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var result = await service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1, 2]);

        Assert.True(result.Succeeded);
        var availability = Assert.IsType<FisioMarca.Application.DTOs.AvailabilityDto>(result.Value);
        Assert.True(availability.IsOpen);
        Assert.Equal(18, availability.Slots.Count);
        Assert.Equal(2, availability.ServiceCount);
        Assert.Equal(90, availability.TotalDurationMinutes);

        Assert.Equal("occupied", availability.Slots.Single(slot => slot.StartTime == "07:00").State);
        Assert.Equal("occupied", availability.Slots.Single(slot => slot.StartTime == "07:30").State);
        Assert.Equal("available", availability.Slots.Single(slot => slot.StartTime == "08:00").State);
        Assert.Equal("available", availability.Slots.Single(slot => slot.StartTime == "10:30").State);
        Assert.Equal("outside", availability.Slots.Single(slot => slot.StartTime == "11:00").State);
        Assert.Equal("available", availability.Slots.Single(slot => slot.StartTime == "14:00").State);

        var weekend = await service.GetAvailabilityAsync(new DateOnly(2027, 1, 9), [1]);
        Assert.False(weekend.Value!.IsOpen);
        Assert.Equal("weekend", weekend.Value.ClosedReason);
        Assert.Empty(weekend.Value.Slots);

        var holiday = await service.GetAvailabilityAsync(new DateOnly(2027, 3, 25), [1]);
        Assert.False(holiday.Value!.IsOpen);
        Assert.Equal("holiday", holiday.Value.ClosedReason);
        Assert.Contains("Jueves Santo", holiday.Value.ClosedMessage);
    }

    [Fact]
    public async Task CancelAsync_ClientWithLessThan24Hours_FailsAndKeepsProgramada()
    {
        var repo = CreateRepository();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddHours(10), price: 65m);
        repo.Appointments.Add(appointment);
        var service = CreateService(repo);

        var result = await service.CancelAsync("client-1", isAdmin: false, appointment.Id);

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Validation, result.ErrorType);
        Assert.Equal(AppointmentStatus.Programada, appointment.Status);
    }

    [Fact]
    public async Task CancelAsync_WithMoreThan24Hours_CancelsFreesSlotAndCannotCancelAgain()
    {
        var repo = CreateRepository();
        var startUtc = new DateTime(2027, 1, 6, 12, 0, 0, DateTimeKind.Utc);
        var appointment = NewAppointment("client-1", 1, serviceId: 1, startUtc, price: 65m);
        repo.Appointments.Add(appointment);
        var service = CreateService(repo);

        var before = await service.GetAvailabilityAsync(new DateOnly(2027, 1, 6), [1]);
        Assert.Equal("occupied", before.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);

        var cancelled = await service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        Assert.True(cancelled.Succeeded);
        Assert.Equal("Cancelada", cancelled.Value!.Status);

        var after = await service.GetAvailabilityAsync(new DateOnly(2027, 1, 6), [1]);
        Assert.Equal("available", after.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);

        var again = await service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        Assert.False(again.Succeeded);
        Assert.Equal(BookingError.Conflict, again.ErrorType);
    }

    [Fact]
    public async Task CancelOrReschedule_ForeignAppointment_ReturnsNotFound()
    {
        var repo = CreateRepository();
        var appointment = NewAppointment("other", 1, serviceId: 1, NowUtc.AddDays(2), price: 65m);
        repo.Appointments.Add(appointment);
        var service = CreateService(repo);

        var cancel = await service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        var reschedule = await service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", null));

        Assert.Equal(BookingError.NotFound, cancel.ErrorType);
        Assert.Equal(BookingError.NotFound, reschedule.ErrorType);
        Assert.Equal(AppointmentStatus.Programada, appointment.Status);
    }

    [Fact]
    public async Task RescheduleAsync_UpdatesTimeAndCurrentPrice_AndKeepsProgramada()
    {
        var repo = CreateRepository();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddDays(2), price: 60m);
        repo.Appointments.Add(appointment);
        repo.Services.Single(service => service.Id == 1).Price = 75m;
        var service = CreateService(repo);

        var result = await service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", null));

        Assert.True(result.Succeeded);
        var updated = result.Value!;
        Assert.Equal("Programada", updated.Status);
        Assert.Equal(75m, updated.ServicePrice);
        Assert.Equal(new DateTime(2027, 1, 6, 14, 0, 0, DateTimeKind.Utc), updated.StartUtc);
        Assert.Equal(new DateTime(2027, 1, 6, 14, 45, 0, DateTimeKind.Utc), updated.EndUtc);
    }

    [Fact]
    public async Task RescheduleAsync_WhenNewSlotIsOccupied_ReturnsConflictAndKeepsOriginalData()
    {
        var repo = CreateRepository();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddDays(2), price: 65m);
        repo.Appointments.Add(appointment);
        repo.Appointments.Add(NewAppointment("other", 2, serviceId: 2, new DateTime(2027, 1, 6, 14, 0, 0, DateTimeKind.Utc)));
        var service = CreateService(repo);

        var result = await service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Equal(NowUtc.AddDays(2), appointment.StartUtc);
        Assert.Equal(AppointmentStatus.Programada, appointment.Status);
    }

    [Fact]
    public async Task MarkAttendedAsync_RequiresStartInPast_AndBlocksFurtherChanges()
    {
        var repo = CreateRepository();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddHours(1), price: 65m);
        repo.Appointments.Add(appointment);
        var timeProvider = new FakeTimeProvider(NowUtc);
        var service = CreateService(repo, timeProvider);

        var tooEarly = await service.MarkAttendedAsync(appointment.Id);
        Assert.False(tooEarly.Succeeded);
        Assert.Equal(BookingError.Validation, tooEarly.ErrorType);

        timeProvider.Advance(TimeSpan.FromHours(2));
        var attended = await service.MarkAttendedAsync(appointment.Id);
        Assert.True(attended.Succeeded);
        Assert.Equal("Atendida", attended.Value!.Status);

        var cancel = await service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        var reschedule = await service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-10", "09:00", null));
        Assert.Equal(BookingError.Conflict, cancel.ErrorType);
        Assert.Equal(BookingError.Conflict, reschedule.ErrorType);
    }

    private static AppointmentService CreateService(FakeAppointmentRepository repo) =>
        CreateService(repo, new FakeTimeProvider(NowUtc));

    private static AppointmentService CreateService(FakeAppointmentRepository repo, TimeProvider timeProvider)
    {
        return new AppointmentService(repo, timeProvider, new BookingOptions());
    }

    private static FakeAppointmentRepository CreateRepository()
    {
        var repo = new FakeAppointmentRepository(NowUtc);
        repo.Services.AddRange(
        [
            new Service { Id = 1, Name = "Cervicalgia", Price = 65m, IsActive = true },
            new Service { Id = 2, Name = "Descarga muscular", Price = 60m, IsActive = true },
            new Service { Id = 3, Name = "Lumbalgia", Price = 70m, IsActive = true },
            new Service { Id = 4, Name = "Vendaje neuromuscular", Price = 50m, IsActive = true }
        ]);
        repo.Holidays.Add(new Holiday { Date = new DateOnly(2027, 3, 25), Name = "Jueves Santo" });
        return repo;
    }

    private static Appointment NewAppointment(
        string userId,
        int id,
        int serviceId,
        DateTime startUtc,
        decimal price = 65m)
    {
        return new Appointment
        {
            Id = id,
            UserId = userId,
            ServiceId = serviceId,
            ServiceName = serviceId == 1 ? "Cervicalgia" : "Descarga muscular",
            ServicePrice = price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(BookingRules.AppointmentDurationMinutes),
            Status = AppointmentStatus.Programada,
            CreatedAtUtc = NowUtc
        };
    }

    private sealed class FakeTimeProvider : TimeProvider
    {
        private DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTime utcNow)
        {
            _utcNow = new DateTimeOffset(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc));
        }

        public override DateTimeOffset GetUtcNow() => _utcNow;

        public void Advance(TimeSpan duration) => _utcNow = _utcNow.Add(duration);
    }

    private sealed class FakeAppointmentRepository : IAppointmentRepository
    {
        private readonly DateTime _nowUtc;

        public FakeAppointmentRepository(DateTime nowUtc)
        {
            _nowUtc = nowUtc;
        }

        public List<Service> Services { get; } = [];

        public List<Holiday> Holidays { get; } = [];

        public List<Appointment> Appointments { get; } = [];

        public Task<IReadOnlyList<Service>> GetActiveServicesAsync(
            IReadOnlyCollection<int> serviceIds,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<Service> result = Services
                .Where(service => service.IsActive && serviceIds.Contains(service.Id))
                .ToList();
            return Task.FromResult(result);
        }

        public Task<Holiday?> GetHolidayAsync(DateOnly date, CancellationToken cancellationToken)
        {
            return Task.FromResult(Holidays.FirstOrDefault(holiday => holiday.Date == date));
        }

        public Task<IReadOnlyList<Appointment>> GetOccupiedForRangeAsync(
            DateTime startUtc,
            DateTime endUtc,
            int? excludeAppointmentId,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<Appointment> result = Appointments
                .Where(appointment =>
                    appointment.Status != AppointmentStatus.Cancelada &&
                    appointment.StartUtc < endUtc &&
                    appointment.EndUtc > startUtc &&
                    appointment.Id != excludeAppointmentId)
                .ToList();
            return Task.FromResult(result);
        }

        public Task<IReadOnlyList<Appointment>> GetByUserAsync(string userId, CancellationToken cancellationToken)
        {
            IReadOnlyList<Appointment> result = Appointments
                .Where(appointment => appointment.UserId == userId)
                .OrderByDescending(appointment => appointment.StartUtc)
                .ToList();
            return Task.FromResult(result);
        }

        public Task<Appointment?> GetByIdAsync(int appointmentId, CancellationToken cancellationToken)
        {
            return Task.FromResult(Appointments.FirstOrDefault(appointment => appointment.Id == appointmentId));
        }

        public void AddRange(IEnumerable<Appointment> appointments)
        {
            foreach (var appointment in appointments)
            {
                appointment.Id = Appointments.Count == 0 ? 1 : Appointments.Max(item => item.Id) + 1;
                Appointments.Add(appointment);
            }
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken)
        {
            return Task.CompletedTask;
        }

        public Task<T> WithExclusiveBookingLockAsync<T>(
            Func<CancellationToken, Task<T>> action,
            CancellationToken cancellationToken)
        {
            return action(cancellationToken);
        }
    }
}
