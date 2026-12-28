using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Payments;

namespace FisioMarca.Tests.Unit;

public class AppointmentServiceTests
{
    // 10:00 en Lima (UTC-5) del lunes 4 de enero de 2027.
    private static readonly DateTime NowUtc = new(2027, 1, 4, 15, 0, 0, DateTimeKind.Utc);

    [Fact]
    public async Task CreateAsync_WithThreeServices_CreatesPendingPaymentAppointmentsAndCheckoutOrder()
    {
        var ctx = new TestContext();

        var result = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2, 3], "2027-01-05", "07:00", "  Lumbalgia leve  "));

        Assert.True(result.Succeeded);
        var booking = Assert.IsType<BookingResultDto>(result.Value);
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
            Assert.Equal("PendientePago", appointment.Status);
            Assert.Equal("Pendiente", appointment.PaymentStatus);
            Assert.Equal("Lumbalgia leve", appointment.Notes);
            Assert.Equal(NowUtc.AddMinutes(PaymentRules.HoldMinutes), appointment.PaymentExpiresAtUtc);
            Assert.NotNull(appointment.CheckoutUrl);
        });

        var payment = Assert.IsType<PaymentCheckoutDto>(booking.Payment);
        Assert.Equal("Pendiente", payment.Status);
        Assert.Equal(195m, payment.Amount);
        Assert.Equal("Fake", payment.Provider);
        Assert.Equal(NowUtc.AddMinutes(15), payment.ExpiresAtUtc);
        Assert.Equal($"http://localhost:5173/pago/{payment.Reference}", payment.CheckoutUrl);
        Assert.Equal(payment.Reference, booking.Appointments[0].PaymentReference);

        Assert.Equal(3, ctx.Repo.Appointments.Count);
        var order = Assert.Single(ctx.Payments.Orders);
        Assert.Equal(195m, order.Amount);
        Assert.Equal(PaymentStatus.Pendiente, order.Status);
        Assert.Equal(3, order.Appointments.Count);
        Assert.False(string.IsNullOrWhiteSpace(order.ProviderOrderId));
    }

    [Fact]
    public async Task CreateAsync_WhileHoldIsActive_ReturnsConflict_AndAfterExpiryAllowsBookingAgain()
    {
        var ctx = new TestContext();
        var first = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1], "2027-01-05", "07:00", null));
        Assert.True(first.Succeeded);

        var duringHold = await ctx.Service.CreateAsync(
            "client-2",
            new CreateAppointmentCommand([1], "2027-01-05", "07:00", null));
        Assert.False(duringHold.Succeeded);
        Assert.Equal(BookingError.Conflict, duringHold.ErrorType);

        ctx.Time.Advance(TimeSpan.FromMinutes(PaymentRules.HoldMinutes + 1));

        var afterExpiry = await ctx.Service.CreateAsync(
            "client-2",
            new CreateAppointmentCommand([1], "2027-01-05", "07:00", null));
        Assert.True(afterExpiry.Succeeded);
        Assert.Equal(2, ctx.Payments.Orders.Count);
    }

    [Fact]
    public async Task GetAvailabilityAsync_ShowsActiveHoldAsOccupied_AndReleasesItAfterExpiry()
    {
        var ctx = new TestContext();
        var booking = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1], "2027-01-05", "07:00", null));
        Assert.True(booking.Succeeded);

        var duringHold = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1]);
        Assert.Equal("occupied", duringHold.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);
        Assert.Equal("occupied", duringHold.Value.Slots.Single(slot => slot.StartTime == "07:30").State);
        Assert.Equal("available", duringHold.Value.Slots.Single(slot => slot.StartTime == "08:00").State);

        ctx.Time.Advance(TimeSpan.FromMinutes(PaymentRules.HoldMinutes + 1));

        var afterExpiry = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1]);
        Assert.Equal("available", afterExpiry.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);
    }

    [Fact]
    public async Task CreateAsync_WhenMultipleAppointmentsDoNotFitInBlock_FailsAndCreatesNothing()
    {
        var ctx = new TestContext();

        var result = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2], "2027-01-05", "11:00", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Empty(ctx.Repo.Appointments);
        Assert.Empty(ctx.Payments.Orders);
    }

    [Fact]
    public async Task CreateOrAvailability_WithMoreThanThreeServices_FailsValidation()
    {
        var ctx = new TestContext();

        var create = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2, 3, 4], "2027-01-05", "07:00", null));

        Assert.False(create.Succeeded);
        Assert.Equal(BookingError.Validation, create.ErrorType);
        Assert.Contains("3", create.Error);
        Assert.Empty(ctx.Repo.Appointments);

        var availability = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1, 2, 3, 4]);
        Assert.False(availability.Succeeded);
        Assert.Equal(BookingError.Validation, availability.ErrorType);
    }

    [Fact]
    public async Task CreateAsync_WhenSlotOverlapsExistingAppointment_ReturnsConflictAndDoesNotCreate()
    {
        var ctx = new TestContext();
        ctx.Repo.Appointments.Add(NewAppointment("other", 1, serviceId: 1, new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc)));

        var result = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([2], "2027-01-05", "07:30", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Single(ctx.Repo.Appointments);
        Assert.Empty(ctx.Payments.Orders);
    }

    [Fact]
    public async Task GetAvailabilityAsync_ReturnsSlotStatesAndClosedReasons()
    {
        var ctx = new TestContext();
        // Ocupa 07:00–07:45 (12:00–12:45 UTC).
        ctx.Repo.Appointments.Add(NewAppointment("other", 1, serviceId: 1, new DateTime(2027, 1, 5, 12, 0, 0, DateTimeKind.Utc)));

        var result = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1, 2]);

        Assert.True(result.Succeeded);
        var availability = Assert.IsType<AvailabilityDto>(result.Value);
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

        var weekend = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 9), [1]);
        Assert.False(weekend.Value!.IsOpen);
        Assert.Equal("weekend", weekend.Value.ClosedReason);
        Assert.Empty(weekend.Value.Slots);

        var holiday = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 3, 25), [1]);
        Assert.False(holiday.Value!.IsOpen);
        Assert.Equal("holiday", holiday.Value.ClosedReason);
        Assert.Contains("Jueves Santo", holiday.Value.ClosedMessage);
    }

    [Fact]
    public async Task CancelAsync_ClientWithLessThan24Hours_CancelsWithoutRefund()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddHours(10), price: 65m);
        ctx.Repo.Appointments.Add(appointment);
        var order = await ctx.AttachApprovedOrderAsync(appointment);

        var result = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);

        Assert.True(result.Succeeded);
        Assert.Equal("Cancelada", result.Value!.Status);
        Assert.Equal(AppointmentStatus.Cancelada, appointment.Status);
        Assert.Equal(PaymentStatus.Aprobado, order.Status);
        Assert.Equal(0m, order.RefundedAmount);
        Assert.Empty(order.Refunds);
    }

    [Fact]
    public async Task CancelAsync_AdminWithLessThan24Hours_RefundsPaidAppointmentInFull()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddHours(10), price: 65m);
        ctx.Repo.Appointments.Add(appointment);
        var order = await ctx.AttachApprovedOrderAsync(appointment);

        var result = await ctx.Service.CancelAsync("admin-1", isAdmin: true, appointment.Id);

        Assert.True(result.Succeeded);
        Assert.Equal(AppointmentStatus.Cancelada, appointment.Status);
        Assert.Equal(PaymentStatus.Reembolsado, order.Status);
        Assert.Equal(65m, order.RefundedAmount);
        var refund = Assert.Single(order.Refunds);
        Assert.Equal(PaymentRules.AdminCancellationReason, refund.Reason);
        Assert.NotNull(refund.ProviderRefundId);
    }

    [Fact]
    public async Task CancelAsync_PaidWithMoreThan24Hours_RefundsAutomatically()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, new DateTime(2027, 1, 7, 14, 0, 0, DateTimeKind.Utc), price: 65m);
        ctx.Repo.Appointments.Add(appointment);
        var order = await ctx.AttachApprovedOrderAsync(appointment);

        var result = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);

        Assert.True(result.Succeeded);
        Assert.Equal(AppointmentStatus.Cancelada, appointment.Status);
        Assert.Equal(PaymentStatus.Reembolsado, order.Status);
        Assert.Equal(65m, order.RefundedAmount);
        Assert.Equal(0m, order.NetPaidAmount);
        var refund = Assert.Single(order.Refunds);
        Assert.Equal(appointment.Id, refund.AppointmentId);
        Assert.Equal(65m, refund.Amount);
        Assert.Equal(PaymentRules.ClientCancellationReason, refund.Reason);
        Assert.NotNull(refund.ProviderRefundId);
    }

    [Fact]
    public async Task CancelAsync_PaidMultiService_RefundsOnlyTheCancelledAppointment()
    {
        var ctx = new TestContext();
        var first = NewAppointment("client-1", 1, serviceId: 1, new DateTime(2027, 1, 7, 14, 0, 0, DateTimeKind.Utc), price: 65m);
        var second = NewAppointment("client-1", 2, serviceId: 2, new DateTime(2027, 1, 7, 14, 45, 0, DateTimeKind.Utc), price: 60m);
        ctx.Repo.Appointments.AddRange([first, second]);
        var order = await ctx.AttachApprovedOrderAsync(first, second);

        var cancelFirst = await ctx.Service.CancelAsync("client-1", isAdmin: false, first.Id);

        Assert.True(cancelFirst.Succeeded);
        Assert.Equal(PaymentStatus.ReembolsoParcial, order.Status);
        Assert.Equal(65m, order.RefundedAmount);
        Assert.Equal(60m, order.NetPaidAmount);
        Assert.Equal(AppointmentStatus.Programada, second.Status);
        var refund = Assert.Single(order.Refunds);
        Assert.Equal(first.Id, refund.AppointmentId);
        Assert.Equal(65m, refund.Amount);

        var cancelSecond = await ctx.Service.CancelAsync("client-1", isAdmin: false, second.Id);

        Assert.True(cancelSecond.Succeeded);
        Assert.Equal(PaymentStatus.Reembolsado, order.Status);
        Assert.Equal(125m, order.RefundedAmount);
        Assert.Equal(2, order.Refunds.Count);
    }

    [Fact]
    public async Task CancelAsync_PendingPayment_ReleasesHoldWithoutRefund()
    {
        var ctx = new TestContext();
        var booking = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1, 2], "2027-01-05", "07:00", null));
        Assert.True(booking.Succeeded);
        var order = Assert.Single(ctx.Payments.Orders);
        var firstAppointment = ctx.Repo.Appointments[0];

        var cancelled = await ctx.Service.CancelAsync("client-1", isAdmin: false, firstAppointment.Id);

        Assert.True(cancelled.Succeeded);
        Assert.Equal(PaymentStatus.Cancelado, order.Status);
        Assert.Equal(0m, order.RefundedAmount);
        Assert.Empty(order.Refunds);
        Assert.All(ctx.Repo.Appointments, appointment => Assert.Equal(AppointmentStatus.Cancelada, appointment.Status));

        var availability = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 5), [1]);
        Assert.Equal("available", availability.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);
    }

    [Fact]
    public async Task CancelAsync_WithMoreThan24Hours_CancelsFreesSlotAndCannotCancelAgain()
    {
        var ctx = new TestContext();
        var startUtc = new DateTime(2027, 1, 6, 12, 0, 0, DateTimeKind.Utc);
        var appointment = NewAppointment("client-1", 1, serviceId: 1, startUtc, price: 65m);
        ctx.Repo.Appointments.Add(appointment);

        var before = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 6), [1]);
        Assert.Equal("occupied", before.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);

        var cancelled = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        Assert.True(cancelled.Succeeded);
        Assert.Equal("Cancelada", cancelled.Value!.Status);

        var after = await ctx.Service.GetAvailabilityAsync(new DateOnly(2027, 1, 6), [1]);
        Assert.Equal("available", after.Value!.Slots.Single(slot => slot.StartTime == "07:00").State);

        var again = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        Assert.False(again.Succeeded);
        Assert.Equal(BookingError.Conflict, again.ErrorType);
    }

    [Fact]
    public async Task CancelOrReschedule_ForeignAppointment_ReturnsNotFound()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("other", 1, serviceId: 1, NowUtc.AddDays(2), price: 65m);
        ctx.Repo.Appointments.Add(appointment);

        var cancel = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        var reschedule = await ctx.Service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", null));

        Assert.Equal(BookingError.NotFound, cancel.ErrorType);
        Assert.Equal(BookingError.NotFound, reschedule.ErrorType);
        Assert.Equal(AppointmentStatus.Programada, appointment.Status);
    }

    [Fact]
    public async Task RescheduleAsync_UnpaidAppointment_UpdatesTimeAndCurrentPrice_AndKeepsProgramada()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddDays(2), price: 60m);
        ctx.Repo.Appointments.Add(appointment);
        ctx.Repo.Services.Single(service => service.Id == 1).Price = 75m;

        var result = await ctx.Service.RescheduleAsync(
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
    public async Task RescheduleAsync_PaidAppointment_KeepsPaidPriceAndService_AndRejectsServiceChange()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddDays(2), price: 60m);
        ctx.Repo.Appointments.Add(appointment);
        var order = await ctx.AttachApprovedOrderAsync(appointment);
        ctx.Repo.Services.Single(service => service.Id == 1).Price = 75m;

        var changeService = await ctx.Service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", 2));
        Assert.False(changeService.Succeeded);
        Assert.Equal(BookingError.Validation, changeService.ErrorType);

        var sameService = await ctx.Service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-06", "09:00", null));

        Assert.True(sameService.Succeeded);
        var updated = sameService.Value!;
        Assert.Equal("Programada", updated.Status);
        Assert.Equal(1, updated.ServiceId);
        Assert.Equal(60m, updated.ServicePrice);
        Assert.Equal(new DateTime(2027, 1, 6, 14, 0, 0, DateTimeKind.Utc), updated.StartUtc);
        Assert.Equal(PaymentStatus.Aprobado, order.Status);
        Assert.Equal(60m, order.Amount);
    }

    [Fact]
    public async Task RescheduleAsync_WhenNewSlotIsOccupied_ReturnsConflictAndKeepsOriginalData()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddDays(2), price: 65m);
        ctx.Repo.Appointments.Add(appointment);
        ctx.Repo.Appointments.Add(NewAppointment("other", 2, serviceId: 2, new DateTime(2027, 1, 6, 14, 0, 0, DateTimeKind.Utc)));

        var result = await ctx.Service.RescheduleAsync(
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
    public async Task RescheduleAsync_UnpaidHold_IsRejectedAsNotScheduled()
    {
        var ctx = new TestContext();
        var booking = await ctx.Service.CreateAsync(
            "client-1",
            new CreateAppointmentCommand([1], "2027-01-05", "07:00", null));
        Assert.True(booking.Succeeded);
        var held = ctx.Repo.Appointments[0];

        var result = await ctx.Service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            held.Id,
            new RescheduleAppointmentCommand("2027-01-05", "09:00", null));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Conflict, result.ErrorType);
        Assert.Equal(AppointmentStatus.PendientePago, held.Status);
    }

    [Fact]
    public async Task MarkAttendedAsync_RequiresStartInPast_AndBlocksFurtherChanges()
    {
        var ctx = new TestContext();
        var appointment = NewAppointment("client-1", 1, serviceId: 1, NowUtc.AddHours(1), price: 65m);
        ctx.Repo.Appointments.Add(appointment);

        var tooEarly = await ctx.Service.MarkAttendedAsync(appointment.Id);
        Assert.False(tooEarly.Succeeded);
        Assert.Equal(BookingError.Validation, tooEarly.ErrorType);

        ctx.Time.Advance(TimeSpan.FromHours(2));
        var attended = await ctx.Service.MarkAttendedAsync(appointment.Id);
        Assert.True(attended.Succeeded);
        Assert.Equal("Atendida", attended.Value!.Status);

        var cancel = await ctx.Service.CancelAsync("client-1", isAdmin: false, appointment.Id);
        var reschedule = await ctx.Service.RescheduleAsync(
            "client-1",
            isAdmin: false,
            appointment.Id,
            new RescheduleAppointmentCommand("2027-01-10", "09:00", null));
        Assert.Equal(BookingError.Conflict, cancel.ErrorType);
        Assert.Equal(BookingError.Conflict, reschedule.ErrorType);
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

    private sealed class TestContext
    {
        public TestContext()
        {
            Time = new FakeTimeProvider(NowUtc);
            Repo = new FakeAppointmentRepository();
            Repo.Services.AddRange(
            [
                new Service { Id = 1, Name = "Cervicalgia", Price = 65m, IsActive = true },
                new Service { Id = 2, Name = "Descarga muscular", Price = 60m, IsActive = true },
                new Service { Id = 3, Name = "Lumbalgia", Price = 70m, IsActive = true },
                new Service { Id = 4, Name = "Vendaje neuromuscular", Price = 50m, IsActive = true }
            ]);
            Repo.Holidays.Add(new Holiday { Date = new DateOnly(2027, 3, 25), Name = "Jueves Santo" });
            Payments = new FakePaymentOrderRepository();
            Gateway = new FakePaymentGateway();
            PaymentService = new PaymentService(
                Payments,
                Gateway,
                new AcceptAllWebhookVerifier(),
                Time,
                new PaymentOptions());
            Service = new AppointmentService(Repo, PaymentService, Time, new BookingOptions());
        }

        public FakeTimeProvider Time { get; }

        public FakeAppointmentRepository Repo { get; }

        public FakePaymentOrderRepository Payments { get; }

        public FakePaymentGateway Gateway { get; }

        public PaymentService PaymentService { get; }

        public AppointmentService Service { get; }

        public async Task<PaymentOrder> AttachApprovedOrderAsync(params Appointment[] appointments)
        {
            var nowUtc = Time.GetUtcNow().UtcDateTime;
            var order = PaymentService.CreateOrderForBooking(
                appointments[0].UserId,
                "client@testuser.com",
                appointments,
                nowUtc);
            await PaymentService.StartCheckoutAsync(order, CancellationToken.None);
            Payments.Add(order);

            var simulated = await PaymentService.SimulateAsync(
                appointments[0].UserId,
                isAdmin: false,
                order.Reference,
                "approved",
                CancellationToken.None);
            Assert.True(simulated.Succeeded);
            Assert.Equal(PaymentStatus.Aprobado, order.Status);
            return order;
        }
    }

    private sealed class AcceptAllWebhookVerifier : IPaymentWebhookVerifier
    {
        public bool IsValid(string dataId, string? signatureHeader, string? requestId) => true;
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

    private sealed class FakePaymentOrderRepository : IPaymentOrderRepository
    {
        public List<PaymentOrder> Orders { get; } = [];

        public Task<PaymentOrder?> GetByReferenceAsync(string reference, CancellationToken cancellationToken) =>
            Task.FromResult(Orders.FirstOrDefault(order => order.Reference == reference));

        public Task<PaymentOrder?> GetByIdAsync(int paymentOrderId, CancellationToken cancellationToken) =>
            Task.FromResult(Orders.FirstOrDefault(order => order.Id == paymentOrderId));

        public Task<PaymentOrder?> GetByProviderOrderIdAsync(string providerOrderId, CancellationToken cancellationToken) =>
            Task.FromResult(Orders.FirstOrDefault(order => order.ProviderOrderId == providerOrderId));

        public Task<IReadOnlyList<PaymentOrder>> GetExpiredPendingAsync(
            DateTime nowUtc,
            int maxRows,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<PaymentOrder> result = Orders
                .Where(order => order.Status == PaymentStatus.Pendiente && order.ExpiresAtUtc <= nowUtc)
                .OrderBy(order => order.ExpiresAtUtc)
                .Take(maxRows)
                .ToList();
            return Task.FromResult(result);
        }

        public void Add(PaymentOrder order)
        {
            if (order.Id == 0)
            {
                order.Id = Orders.Count == 0 ? 1 : Orders.Max(item => item.Id) + 1;
            }

            if (!Orders.Contains(order))
            {
                Orders.Add(order);
            }
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;

        public Task<T> WithExclusiveLockAsync<T>(
            Func<CancellationToken, Task<T>> action,
            CancellationToken cancellationToken) => action(cancellationToken);
    }

    private sealed class FakeAppointmentRepository : IAppointmentRepository
    {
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
            DateTime nowUtc,
            int? excludeAppointmentId,
            CancellationToken cancellationToken)
        {
            IReadOnlyList<Appointment> result = Appointments
                .Where(appointment =>
                    (appointment.Status == AppointmentStatus.Programada ||
                     appointment.Status == AppointmentStatus.Atendida ||
                     (appointment.Status == AppointmentStatus.PendientePago &&
                      appointment.PaymentOrder is not null &&
                      appointment.PaymentOrder.Status == PaymentStatus.Pendiente &&
                      appointment.PaymentOrder.ExpiresAtUtc > nowUtc)) &&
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
