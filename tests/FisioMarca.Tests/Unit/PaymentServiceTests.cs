using System.Security.Cryptography;
using System.Text;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Payments;

namespace FisioMarca.Tests.Unit;

public class PaymentServiceTests
{
    private static readonly DateTime NowUtc = new(2027, 1, 4, 15, 0, 0, DateTimeKind.Utc);

    [Fact]
    public async Task CreateOrderAndCheckout_CreatesPendingHoldFor15Minutes_WithFrontendResultUrl()
    {
        var ctx = new TestContext();
        var appointments = new[]
        {
            NewAppointment(1, "Cervicalgia", 65m, NowUtc.AddDays(1)),
            NewAppointment(2, "Descarga muscular", 60m, NowUtc.AddDays(1).AddMinutes(45))
        };

        var order = ctx.Payments.CreateOrderForBooking("client-1", "client@testuser.com", appointments, NowUtc);
        await ctx.Payments.StartCheckoutAsync(order, CancellationToken.None);
        ctx.Repository.Add(order);

        Assert.Equal(PaymentStatus.Pendiente, order.Status);
        Assert.Equal(125m, order.Amount);
        Assert.Equal(NowUtc.AddMinutes(PaymentRules.HoldMinutes), order.ExpiresAtUtc);
        Assert.Equal("Fake", order.Provider);
        Assert.StartsWith("FM-20270104-", order.Reference);
        Assert.Equal($"http://localhost:5173/pago/{order.Reference}", order.CheckoutUrl);
        Assert.All(appointments, appointment => Assert.Same(order, appointment.PaymentOrder));

        var dto = ctx.Payments.ToCheckoutDto(order);
        Assert.Equal("Pendiente", dto.Status);
        Assert.Equal(125m, dto.Amount);
        Assert.Equal(DateTimeKind.Utc, dto.ExpiresAtUtc.Kind);
    }

    [Fact]
    public async Task SimulateApproved_ConfirmsAppointments_AndKeepsPaidAmount()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 2);

        var result = await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "approved", CancellationToken.None);

        Assert.True(result.Succeeded);
        var dto = result.Value!;
        Assert.Equal("Aprobado", dto.Status);
        Assert.Equal(125m, dto.Amount);
        Assert.Equal(125m, dto.NetPaidAmount);
        Assert.Equal(0m, dto.RefundedAmount);
        Assert.Null(dto.CheckoutUrl);
        Assert.NotNull(dto.PaidAtUtc);
        Assert.True(dto.CanSimulate);
        Assert.All(dto.Appointments, appointment => Assert.Equal("Programada", appointment.Status));
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Programada, appointment.Status));

        // Una segunda simulación sobre una orden ya aprobada no cambia el resultado.
        var again = await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "rejected", CancellationToken.None);
        Assert.True(again.Succeeded);
        Assert.Equal("Aprobado", again.Value!.Status);
    }

    [Fact]
    public async Task SimulateRejected_ClosesOrderReleasesHold_AndReturnsNoCheckoutUrl()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);

        var result = await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "rejected", CancellationToken.None);

        Assert.True(result.Succeeded);
        Assert.Equal("Rechazado", result.Value!.Status);
        Assert.Equal("rejected_by_issuer", result.Value.StatusDetail);
        Assert.Null(result.Value.CheckoutUrl);
        Assert.Equal(0m, result.Value.NetPaidAmount);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Cancelada, appointment.Status));
        Assert.Empty(order.Refunds);
    }

    [Fact]
    public async Task SimulatePending_KeepsOrderPendingWithManualReviewDetail()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);

        var result = await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "pending", CancellationToken.None);

        Assert.True(result.Succeeded);
        Assert.Equal("Pendiente", result.Value!.Status);
        Assert.Equal("pending_review_manual", result.Value.StatusDetail);
        Assert.NotNull(result.Value.CheckoutUrl);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.PendientePago, appointment.Status));
    }

    [Fact]
    public async Task SimulateAsync_ValidatesOutcomeAndOwnership()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);

        var foreign = await ctx.Payments.SimulateAsync("client-2", false, order.Reference, "approved", CancellationToken.None);
        Assert.Equal(BookingError.NotFound, foreign.ErrorType);

        var invalid = await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "otro", CancellationToken.None);
        Assert.Equal(BookingError.Validation, invalid.ErrorType);
        Assert.Equal(PaymentStatus.Pendiente, order.Status);
    }

    [Fact]
    public async Task ExpireStaleOrders_OnlyExpiresAfterHold_AndReleasesAppointments()
    {
        var ctx = new TestContext();
        var first = await ctx.CreateBookingOrderAsync("client-1", 1);

        var noneExpired = await ctx.Payments.ExpireStaleOrdersAsync(CancellationToken.None);
        Assert.Equal(0, noneExpired);
        Assert.Equal(PaymentStatus.Pendiente, first.Status);

        ctx.Time.Advance(TimeSpan.FromMinutes(PaymentRules.HoldMinutes + 1));
        var second = await ctx.CreateBookingOrderAsync("client-2", 1);
        Assert.Equal(PaymentStatus.Pendiente, second.Status);

        var expiredCount = await ctx.Payments.ExpireStaleOrdersAsync(CancellationToken.None);

        Assert.Equal(1, expiredCount);
        Assert.Equal(PaymentStatus.Expirado, first.Status);
        Assert.Equal("expired", first.StatusDetail);
        Assert.All(first.Appointments, appointment => Assert.Equal(AppointmentStatus.Cancelada, appointment.Status));
        Assert.Equal(PaymentStatus.Pendiente, second.Status);
        Assert.All(second.Appointments, appointment => Assert.Equal(AppointmentStatus.PendientePago, appointment.Status));
    }

    [Fact]
    public async Task GetStatus_AfterHoldExpires_ReportsExpiredAndHidesCheckoutUrl()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);
        ctx.Time.Advance(TimeSpan.FromMinutes(16));

        var result = await ctx.Payments.GetStatusAsync("client-1", false, order.Reference, CancellationToken.None);

        Assert.True(result.Succeeded);
        Assert.Equal("Expirado", result.Value!.Status);
        Assert.Null(result.Value.CheckoutUrl);
        Assert.Equal(PaymentStatus.Expirado, order.Status);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Cancelada, appointment.Status));
    }

    [Fact]
    public async Task ExpireStaleOrders_WhenPaymentWasApprovedBeforeExpiry_DoesNotExpireIt()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);
        await ctx.Gateway.SimulateAsync(order.ProviderOrderId!, PaymentSimulationOutcome.Approved, CancellationToken.None);
        ctx.Time.Advance(TimeSpan.FromMinutes(16));

        var expired = await ctx.Payments.ExpireStaleOrdersAsync(CancellationToken.None);

        Assert.Equal(0, expired);
        Assert.Equal(PaymentStatus.Aprobado, order.Status);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Programada, appointment.Status));
    }

    [Fact]
    public async Task ProcessWebhook_RejectsInvalidSignature_AndAcceptsValidOne()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 2);
        await ctx.Gateway.SimulateAsync(order.ProviderOrderId!, PaymentSimulationOutcome.Approved, CancellationToken.None);

        var invalid = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=invalida",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.InvalidSignature, invalid);
        Assert.Equal(PaymentStatus.Pendiente, order.Status);

        var ignored = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "payment",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.Ignored, ignored);
        Assert.Equal(PaymentStatus.Pendiente, order.Status);

        var valid = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.Processed, valid);
        Assert.Equal(PaymentStatus.Aprobado, order.Status);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Programada, appointment.Status));

        // Reintento idempotente del mismo webhook: no duplica ni rompe nada.
        var repeated = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.Processed, repeated);
        Assert.Equal(125m, order.Amount);
        Assert.Equal(0m, order.RefundedAmount);
        Assert.Empty(order.Refunds);

        var unknown = await ctx.Payments.ProcessWebhookAsync(
            "ORD-DESCONOCIDA",
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.OrderNotFound, unknown);
    }

    [Fact]
    public async Task ProcessWebhook_LateApprovedPayment_IsRefundedAutomatically()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 2);
        ctx.Time.Advance(TimeSpan.FromMinutes(16));
        await ctx.Payments.ExpireStaleOrdersAsync(CancellationToken.None);
        Assert.Equal(PaymentStatus.Expirado, order.Status);

        // El cliente terminó pagando cuando la retención ya había vencido.
        await ctx.Gateway.SimulateAsync(order.ProviderOrderId!, PaymentSimulationOutcome.Approved, CancellationToken.None);
        var outcome = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);

        Assert.Equal(PaymentWebhookOutcome.Processed, outcome);
        Assert.Equal(PaymentStatus.Reembolsado, order.Status);
        Assert.Equal(125m, order.RefundedAmount);
        Assert.Equal(0m, order.NetPaidAmount);
        var refund = Assert.Single(order.Refunds);
        Assert.Equal(PaymentRules.LatePaymentReason, refund.Reason);
        Assert.Equal(125m, refund.Amount);
        Assert.NotNull(refund.ProviderRefundId);
        Assert.All(order.Appointments, appointment => Assert.Equal(AppointmentStatus.Cancelada, appointment.Status));
    }

    [Fact]
    public async Task GetStatus_SyncsPartialRefundFromProvider_AndHidesCheckoutUrl()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 2);
        await ctx.Payments.SimulateAsync("client-1", false, order.Reference, "approved", CancellationToken.None);
        await ctx.Payments.GetStatusAsync("client-1", false, order.Reference, CancellationToken.None);

        await ctx.Gateway.RefundAsync(
            new PaymentRefundRequest(
                order.ProviderOrderId!,
                65m,
                IsTotal: false,
                order.ProviderPaymentId,
                PaymentIdempotency.DeterministicKey("test-refund")),
            CancellationToken.None);
        ctx.Time.Advance(TimeSpan.FromSeconds(10));

        // El webhook de reembolso consulta la orden real y sincroniza lo devuelto por el proveedor.
        var synced = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);
        Assert.Equal(PaymentWebhookOutcome.Processed, synced);

        var result = await ctx.Payments.GetStatusAsync("client-1", false, order.Reference, CancellationToken.None);

        Assert.True(result.Succeeded);
        Assert.Equal("ReembolsoParcial", result.Value!.Status);
        Assert.Equal(65m, result.Value.RefundedAmount);
        Assert.Equal(60m, result.Value.NetPaidAmount);
        Assert.Null(result.Value.CheckoutUrl);
        Assert.Equal(PaymentStatus.ReembolsoParcial, order.Status);
    }

    [Fact]
    public async Task GetStatus_ForeignClientGetsNotFound_ButAdminCanRead()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);

        var foreign = await ctx.Payments.GetStatusAsync("client-2", false, order.Reference, CancellationToken.None);
        Assert.Equal(BookingError.NotFound, foreign.ErrorType);

        var admin = await ctx.Payments.GetStatusAsync("admin-1", true, order.Reference, CancellationToken.None);
        Assert.True(admin.Succeeded);
        Assert.Equal(order.Reference, admin.Value!.Reference);
    }

    [Fact]
    public async Task ProcessProviderOrder_WhenProviderFails_ReturnsUnavailable()
    {
        var ctx = new TestContext();
        var order = await ctx.CreateBookingOrderAsync("client-1", 1);
        ctx.Gateway.FailNextCalls = true;

        var outcome = await ctx.Payments.ProcessWebhookAsync(
            order.ProviderOrderId,
            "order",
            "ts=1,v1=firma",
            "req-1",
            CancellationToken.None);

        Assert.Equal(PaymentWebhookOutcome.ProviderUnavailable, outcome);
        Assert.Equal(PaymentStatus.Pendiente, order.Status);
    }

    private static Appointment NewAppointment(int id, string serviceName, decimal price, DateTime startUtc) =>
        new()
        {
            Id = id,
            UserId = "client-1",
            ServiceId = id,
            ServiceName = serviceName,
            ServicePrice = price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(45),
            Status = AppointmentStatus.PendientePago,
            CreatedAtUtc = NowUtc
        };

    private sealed class TestContext
    {
        public TestContext()
        {
            Time = new FakeTimeProvider(NowUtc);
            Repository = new InMemoryPaymentOrderRepository();
            Gateway = new ControllableFakeGateway();
            Payments = new PaymentService(
                Repository,
                Gateway,
                new HeaderWebhookVerifier(),
                Time,
                new PaymentOptions());
        }

        public FakeTimeProvider Time { get; }

        public InMemoryPaymentOrderRepository Repository { get; }

        public ControllableFakeGateway Gateway { get; }

        public PaymentService Payments { get; }

        public async Task<PaymentOrder> CreateBookingOrderAsync(string userId, int serviceCount)
        {
            var nowUtc = Time.GetUtcNow().UtcDateTime;
            var appointments = Enumerable.Range(1, serviceCount)
                .Select(index => new Appointment
                {
                    Id = Repository.NextAppointmentId++,
                    UserId = userId,
                    ServiceId = index,
                    ServiceName = index == 1 ? "Cervicalgia" : "Descarga muscular",
                    ServicePrice = index == 1 ? 65m : 60m,
                    StartUtc = nowUtc.AddDays(2).AddMinutes((index - 1) * 45),
                    EndUtc = nowUtc.AddDays(2).AddMinutes((index - 1) * 45 + 45),
                    Status = AppointmentStatus.PendientePago,
                    CreatedAtUtc = nowUtc
                })
                .ToList();

            var order = Payments.CreateOrderForBooking(userId, "client@testuser.com", appointments, nowUtc);
            await Payments.StartCheckoutAsync(order, CancellationToken.None);
            Repository.Add(order);
            return order;
        }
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

    private sealed class HeaderWebhookVerifier : IPaymentWebhookVerifier
    {
        public bool IsValid(string dataId, string? signatureHeader, string? requestId) =>
            string.Equals(signatureHeader, "ts=1,v1=firma", StringComparison.Ordinal);
    }

    /// <summary>Fake real con la posibilidad de simular una caída del proveedor.</summary>
    private sealed class ControllableFakeGateway : IPaymentGateway, IPaymentSimulator
    {
        private readonly FakePaymentGateway _inner = new();

        public bool FailNextCalls { get; set; }

        public string Name => _inner.Name;

        public Task<PaymentOrderCreation> CreateOrderAsync(PaymentOrderRequest request, CancellationToken cancellationToken)
        {
            ThrowIfFailing();
            return _inner.CreateOrderAsync(request, cancellationToken);
        }

        public Task<PaymentOrderSnapshot> GetOrderAsync(string providerOrderId, CancellationToken cancellationToken)
        {
            ThrowIfFailing();
            return _inner.GetOrderAsync(providerOrderId, cancellationToken);
        }

        public Task<PaymentRefundResult> RefundAsync(PaymentRefundRequest request, CancellationToken cancellationToken)
        {
            ThrowIfFailing();
            return _inner.RefundAsync(request, cancellationToken);
        }

        public Task SimulateAsync(string providerOrderId, PaymentSimulationOutcome outcome, CancellationToken cancellationToken) =>
            _inner.SimulateAsync(providerOrderId, outcome, cancellationToken);

        private void ThrowIfFailing()
        {
            if (FailNextCalls)
            {
                throw new PaymentGatewayUnavailableException("Proveedor no disponible (simulado).");
            }
        }
    }

    private sealed class InMemoryPaymentOrderRepository : IPaymentOrderRepository
    {
        public List<PaymentOrder> Orders { get; } = [];

        public int NextAppointmentId { get; set; } = 1;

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
}

public class MercadoPagoWebhookVerifierTests
{
    private const string Secret = "secreto-de-prueba-webhook";

    [Fact]
    public void IsValid_AcceptsSignatureWithFullManifest()
    {
        var verifier = new MercadoPagoWebhookVerifier(new MercadoPagoOptions { WebhookSecret = Secret });
        var dataId = "ORDTST123";
        var signature = Sign($"id:{dataId.ToLowerInvariant()};request-id:req-42;ts:1700000000;");

        Assert.True(verifier.IsValid(dataId, $"ts=1700000000,v1={signature}", "req-42"));
        // data.id se compara en minúsculas; la firma se calcula con el id en minúsculas.
        Assert.True(verifier.IsValid(dataId.ToLowerInvariant(), $"ts=1700000000,v1={signature}", "req-42"));
    }

    [Fact]
    public void IsValid_OmitsMissingRequestId_AndRejectsTamperedOrIncompleteHeaders()
    {
        var verifier = new MercadoPagoWebhookVerifier(new MercadoPagoOptions { WebhookSecret = Secret });
        var signature = Sign("id:ordtst123;ts:1700000000;");

        Assert.True(verifier.IsValid("ORDTST123", $"ts=1700000000, v1={signature}", requestId: null));
        Assert.False(verifier.IsValid("ORDTST124", $"ts=1700000000,v1={signature}", requestId: null));
        Assert.False(verifier.IsValid("ORDTST123", $"ts=1700000001,v1={signature}", requestId: null));
        Assert.False(verifier.IsValid("ORDTST123", "ts=1700000000", requestId: null));
        Assert.False(verifier.IsValid("ORDTST123", $"v1={signature}", requestId: null));
        Assert.False(verifier.IsValid("ORDTST123", null, null));
    }

    [Fact]
    public void IsValid_WithoutConfiguredSecret_AlwaysRejects()
    {
        var verifier = new MercadoPagoWebhookVerifier(new MercadoPagoOptions());
        var signature = SignWithSecret("id:ordtst123;ts:1700000000;", string.Empty);

        Assert.False(verifier.IsValid("ORDTST123", $"ts=1700000000,v1={signature}", null));
    }

    private static string Sign(string manifest) => SignWithSecret(manifest, Secret);

    private static string SignWithSecret(string manifest, string secret)
    {
        var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(manifest));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
