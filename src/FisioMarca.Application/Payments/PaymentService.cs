using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Payments;

/// <summary>
/// Casos de uso de pagos en línea: creación de la orden al reservar, verificación del estado
/// contra el proveedor (webhook, polling y expiración de retenciones), devoluciones por
/// cancelación y simulación con el proveedor Fake.
/// </summary>
public sealed class PaymentService
{
    private const int StatusSyncThrottleSeconds = 5;
    private const int ExpirationBatchSize = 50;
    private const string DefaultPayerEmail = "cliente@fisiomarca.local";

    private readonly IPaymentOrderRepository _repository;
    private readonly IPaymentGateway _gateway;
    private readonly IPaymentWebhookVerifier _webhookVerifier;
    private readonly TimeProvider _timeProvider;
    private readonly PaymentOptions _options;

    public PaymentService(
        IPaymentOrderRepository repository,
        IPaymentGateway gateway,
        IPaymentWebhookVerifier webhookVerifier,
        TimeProvider timeProvider,
        PaymentOptions options)
    {
        _repository = repository;
        _gateway = gateway;
        _webhookVerifier = webhookVerifier;
        _timeProvider = timeProvider;
        _options = options;
    }

    public bool IsFakeProvider =>
        string.Equals(_gateway.Name, PaymentGatewayNames.Fake, StringComparison.OrdinalIgnoreCase);

    private DateTime NowUtc => _timeProvider.GetUtcNow().UtcDateTime;

    // ---------- Reserva y checkout ----------

    /// <summary>
    /// Construye la orden Pendiente que agrupa las citas recién creadas y las enlaza.
    /// No guarda en base de datos: lo hace el caso de uso de reservas dentro de su bloqueo.
    /// </summary>
    public PaymentOrder CreateOrderForBooking(
        string userId,
        string? payerEmail,
        IReadOnlyList<Appointment> appointments,
        DateTime nowUtc)
    {
        var order = new PaymentOrder
        {
            Reference = NewReference(nowUtc),
            UserId = userId,
            Provider = _gateway.Name,
            Amount = appointments.Sum(appointment => appointment.ServicePrice),
            Status = PaymentStatus.Pendiente,
            PayerEmail = string.IsNullOrWhiteSpace(payerEmail) ? DefaultPayerEmail : payerEmail.Trim(),
            IdempotencyKey = PaymentIdempotency.NewKey(),
            CreatedAtUtc = nowUtc,
            ExpiresAtUtc = nowUtc.AddMinutes(_options.HoldMinutes)
        };

        foreach (var appointment in appointments)
        {
            appointment.PaymentOrder = order;
            order.Appointments.Add(appointment);
        }

        return order;
    }

    public void AddOrder(PaymentOrder order) => _repository.Add(order);

    /// <summary>
    /// Crea la orden en el proveedor (Checkout Pro) y guarda su id y URL de pago en la orden local.
    /// Lanza <see cref="PaymentGatewayUnavailableException"/> si el proveedor no responde.
    /// </summary>
    public async Task StartCheckoutAsync(PaymentOrder order, CancellationToken cancellationToken)
    {
        var baseUrl = _options.FrontendUrl.TrimEnd('/');
        var resultPage = $"{baseUrl}/pago/{order.Reference}";
        var items = order.Appointments
            .OrderBy(appointment => appointment.StartUtc)
            .Select(appointment => new PaymentItemRequest(
                appointment.ServiceName,
                appointment.ServicePrice,
                1,
                $"SVC-{appointment.ServiceId}"))
            .ToList();

        var request = new PaymentOrderRequest(
            order.Reference,
            order.Amount,
            order.PayerEmail ?? DefaultPayerEmail,
            PayerName: null,
            items,
            order.IdempotencyKey,
            CheckoutUrl: resultPage,
            SuccessUrl: $"{resultPage}?result=success",
            FailureUrl: $"{resultPage}?result=failure",
            PendingUrl: $"{resultPage}?result=pending",
            HoldDuration: TimeSpan.FromMinutes(_options.HoldMinutes));

        var creation = await _gateway.CreateOrderAsync(request, cancellationToken);
        order.ProviderOrderId = creation.ProviderOrderId;
        order.CheckoutUrl = string.IsNullOrWhiteSpace(creation.CheckoutUrl) ? resultPage : creation.CheckoutUrl;
        order.LastSyncedAtUtc = NowUtc;
    }

    public PaymentCheckoutDto ToCheckoutDto(PaymentOrder order) => new(
        order.Id,
        order.Reference,
        order.Status.ToString(),
        order.Amount,
        DateTime.SpecifyKind(order.ExpiresAtUtc, DateTimeKind.Utc),
        order.CheckoutUrl ?? string.Empty,
        order.Provider);

    // ---------- Devoluciones por cancelación ----------

    /// <summary>
    /// Registra la devolución que corresponde al cancelar una cita ya pagada: total o parcial
    /// según cuántas citas tenga la orden. El cliente solo recibe devolución con 24 horas o más
    /// de anticipación; el administrador siempre. Si la orden es semilla/antigua sin orden real
    /// en el proveedor, solo se registra localmente.
    /// </summary>
    public async Task RefundCancelledAppointmentAsync(
        PaymentOrder order,
        Appointment appointment,
        bool isAdmin,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        if (!order.HasApprovedPayment)
        {
            return;
        }

        var eligible = isAdmin || PaymentRules.ClientCancellationRefunds(appointment.StartUtc, nowUtc);
        if (!eligible)
        {
            return;
        }

        var remaining = order.Amount - order.RefundedAmount;
        var amount = Math.Min(appointment.ServicePrice, remaining);
        if (amount <= 0m)
        {
            return;
        }

        var reason = isAdmin ? PaymentRules.AdminCancellationReason : PaymentRules.ClientCancellationReason;
        var idempotencyKey = PaymentIdempotency.DeterministicKey($"refund:{order.Reference}:{appointment.Id}");
        var refund = await RefundThroughProviderAsync(order, amount, idempotencyKey, cancellationToken);

        RecordRefund(order, refund, amount, appointment.Id, reason, idempotencyKey, nowUtc);
    }

    /// <summary>Cancela una retención aún no pagada: libera todas sus citas sin devolución.</summary>
    public void CancelPendingOrder(PaymentOrder order, DateTime nowUtc)
    {
        order.Status = PaymentStatus.Cancelado;
        order.StatusDetail = "canceled_by_client";
        order.LastSyncedAtUtc = nowUtc;

        foreach (var appointment in order.Appointments.Where(item => item.Status == AppointmentStatus.PendientePago))
        {
            appointment.Status = AppointmentStatus.Cancelada;
        }
    }

    // ---------- Consulta y sincronización ----------

    public async Task<BookingResult<PaymentStatusDto>> GetStatusAsync(
        string userId,
        bool isAdmin,
        string reference,
        CancellationToken cancellationToken)
    {
        var order = await _repository.GetByReferenceAsync(reference.Trim(), cancellationToken);
        if (order is null || (!isAdmin && !string.Equals(order.UserId, userId, StringComparison.Ordinal)))
        {
            return BookingResult<PaymentStatusDto>.Fail(BookingError.NotFound, "Orden de pago no encontrada.");
        }

        var nowUtc = NowUtc;
        if (NeedsProviderSync(order, nowUtc))
        {
            try
            {
                var snapshot = await _gateway.GetOrderAsync(order.ProviderOrderId!, cancellationToken);
                order = await SyncWithSnapshotAsync(order.Id, snapshot, cancellationToken) ?? order;
            }
            catch (PaymentGatewayUnavailableException)
            {
                // Si el proveedor no responde, se devuelve el último estado conocido; el webhook
                // o el siguiente sondeo volverán a intentarlo.
            }
        }

        return BookingResult<PaymentStatusDto>.Ok(ToStatusDto(order, nowUtc));
    }

    /// <summary>
    /// Atiende una notificación del proveedor: ignora eventos que no son de órdenes, valida la
    /// firma y luego confirma el estado real consultando la orden (nunca confía en el cuerpo).
    /// </summary>
    public async Task<PaymentWebhookOutcome> ProcessWebhookAsync(
        string? dataId,
        string? eventType,
        string? signatureHeader,
        string? requestId,
        CancellationToken cancellationToken)
    {
        var normalizedType = eventType?.Trim();
        if (string.IsNullOrWhiteSpace(dataId) ||
            (!string.Equals(normalizedType, "order", StringComparison.OrdinalIgnoreCase) &&
             !string.Equals(normalizedType, "orders", StringComparison.OrdinalIgnoreCase)))
        {
            return PaymentWebhookOutcome.Ignored;
        }

        if (!_webhookVerifier.IsValid(dataId, signatureHeader, requestId))
        {
            return PaymentWebhookOutcome.InvalidSignature;
        }

        try
        {
            return await ProcessProviderOrderAsync(dataId, cancellationToken)
                ? PaymentWebhookOutcome.Processed
                : PaymentWebhookOutcome.OrderNotFound;
        }
        catch (PaymentGatewayUnavailableException)
        {
            // El proveedor reintenta cada 15 minutos; el próximo intento o el sondeo lo confirman.
            return PaymentWebhookOutcome.ProviderUnavailable;
        }
    }

    /// <summary>Procesa una notificación del proveedor consultando la orden real (GET /v1/orders/{id}).</summary>
    public async Task<bool> ProcessProviderOrderAsync(string providerOrderId, CancellationToken cancellationToken)
    {
        var existing = await _repository.GetByProviderOrderIdAsync(providerOrderId, cancellationToken);
        if (existing is null)
        {
            return false;
        }

        var snapshot = await _gateway.GetOrderAsync(providerOrderId, cancellationToken);
        var updated = await SyncWithSnapshotAsync(existing.Id, snapshot, cancellationToken);
        return updated is not null;
    }

    /// <summary>
    /// Expira retenciones vencidas. Antes de liberar una franja consulta al proveedor por si el
    /// pago se aprobó justo antes del vencimiento. Si el proveedor no responde, se reintenta luego.
    /// </summary>
    public async Task<int> ExpireStaleOrdersAsync(CancellationToken cancellationToken)
    {
        var nowUtc = NowUtc;
        var candidates = await _repository.GetExpiredPendingAsync(nowUtc, ExpirationBatchSize, cancellationToken);
        var expired = 0;

        foreach (var candidate in candidates)
        {
            PaymentOrderSnapshot snapshot;
            if (string.IsNullOrWhiteSpace(candidate.ProviderOrderId) ||
                !string.Equals(candidate.Provider, _gateway.Name, StringComparison.OrdinalIgnoreCase))
            {
                snapshot = new PaymentOrderSnapshot(
                    candidate.ProviderOrderId ?? string.Empty,
                    PaymentGatewayStatus.Expired,
                    0m,
                    0m,
                    null,
                    "expired");
            }
            else
            {
                try
                {
                    snapshot = await _gateway.GetOrderAsync(candidate.ProviderOrderId, cancellationToken);
                }
                catch (PaymentGatewayUnavailableException)
                {
                    continue;
                }
            }

            var updated = await SyncWithSnapshotAsync(candidate.Id, snapshot, cancellationToken);
            if (updated?.Status == PaymentStatus.Expirado)
            {
                expired++;
            }
        }

        return expired;
    }

    /// <summary>Solo con el proveedor Fake: simula el resultado del checkout para desarrollo y E2E.</summary>
    public async Task<BookingResult<PaymentStatusDto>> SimulateAsync(
        string userId,
        bool isAdmin,
        string reference,
        string? outcome,
        CancellationToken cancellationToken)
    {
        if (!IsFakeProvider || _gateway is not IPaymentSimulator simulator)
        {
            return BookingResult<PaymentStatusDto>.Fail(BookingError.NotFound, "No disponible.");
        }

        var order = await _repository.GetByReferenceAsync(reference.Trim(), cancellationToken);
        if (order is null || (!isAdmin && !string.Equals(order.UserId, userId, StringComparison.Ordinal)))
        {
            return BookingResult<PaymentStatusDto>.Fail(BookingError.NotFound, "Orden de pago no encontrada.");
        }

        if (!string.Equals(order.Provider, PaymentGatewayNames.Fake, StringComparison.OrdinalIgnoreCase) ||
            string.IsNullOrWhiteSpace(order.ProviderOrderId))
        {
            return BookingResult<PaymentStatusDto>.Fail(
                BookingError.Conflict,
                "Esta orden no se puede simular porque no pertenece al proveedor de pruebas.");
        }

        if (!TryParseOutcome(outcome, out var parsedOutcome))
        {
            return BookingResult<PaymentStatusDto>.Fail(
                BookingError.Validation,
                "El resultado de la simulación debe ser approved, rejected o pending.");
        }

        var nowUtc = NowUtc;
        if (order.Status != PaymentStatus.Pendiente || nowUtc >= order.ExpiresAtUtc)
        {
            // Si ya venció localmente, primero se sincroniza para reflejar el estado real.
            var current = await GetStatusAsync(userId, isAdmin, reference, cancellationToken);
            if (current.Succeeded && current.Value is not null &&
                (current.Value.Status != nameof(PaymentStatus.Pendiente) || nowUtc >= order.ExpiresAtUtc))
            {
                return current;
            }
        }

        await simulator.SimulateAsync(order.ProviderOrderId, parsedOutcome, cancellationToken);
        var snapshot = await _gateway.GetOrderAsync(order.ProviderOrderId, cancellationToken);
        var updated = await SyncWithSnapshotAsync(order.Id, snapshot, cancellationToken);
        return updated is null
            ? BookingResult<PaymentStatusDto>.Fail(BookingError.NotFound, "Orden de pago no encontrada.")
            : BookingResult<PaymentStatusDto>.Ok(ToStatusDto(updated, NowUtc));
    }

    // ---------- Internos ----------

    private bool NeedsProviderSync(PaymentOrder order, DateTime nowUtc)
    {
        if (string.IsNullOrWhiteSpace(order.ProviderOrderId) ||
            !string.Equals(order.Provider, _gateway.Name, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        if (order.Status != PaymentStatus.Pendiente)
        {
            return false;
        }

        if (nowUtc >= order.ExpiresAtUtc)
        {
            return true;
        }

        return order.LastSyncedAtUtc is null ||
               nowUtc - order.LastSyncedAtUtc.Value >= TimeSpan.FromSeconds(StatusSyncThrottleSeconds);
    }

    private async Task<PaymentOrder?> SyncWithSnapshotAsync(
        int paymentOrderId,
        PaymentOrderSnapshot snapshot,
        CancellationToken cancellationToken)
    {
        return await _repository.WithExclusiveLockAsync(async lockToken =>
        {
            var order = await _repository.GetByIdAsync(paymentOrderId, lockToken);
            if (order is null)
            {
                return null;
            }

            await ApplySnapshotAsync(order, snapshot, NowUtc, lockToken);
            await _repository.SaveChangesAsync(lockToken);
            return order;
        }, cancellationToken);
    }

    private async Task ApplySnapshotAsync(
        PaymentOrder order,
        PaymentOrderSnapshot snapshot,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        order.LastSyncedAtUtc = nowUtc;
        if (!string.IsNullOrWhiteSpace(snapshot.StatusDetail))
        {
            order.StatusDetail = snapshot.StatusDetail;
        }

        // El snapshot solo trae el id de un pago aprobado; si la orden se reintentó tras un
        // intento fallido, reemplaza al id anterior para que los reembolsos apunten al cobro real.
        if (!string.IsNullOrWhiteSpace(snapshot.ProviderPaymentId))
        {
            order.ProviderPaymentId = snapshot.ProviderPaymentId;
        }

        switch (order.Status)
        {
            case PaymentStatus.Pendiente:
                await ApplyToPendingOrderAsync(order, snapshot, nowUtc, cancellationToken);
                break;

            case PaymentStatus.Aprobado:
            case PaymentStatus.ReembolsoParcial:
                ApplyRefundSync(order, snapshot);
                break;

            default:
                // Orden ya cerrada sin cobro (rechazada, expirada o cancelada): si el proveedor
                // confirma un cobro tardío, se devuelve automáticamente en su totalidad.
                if (snapshot.Status == PaymentGatewayStatus.Approved)
                {
                    await RefundLatePaymentAsync(order, snapshot, nowUtc, cancellationToken);
                }
                else if (snapshot.Status is PaymentGatewayStatus.Refunded or PaymentGatewayStatus.PartiallyRefunded)
                {
                    ApplyRefundSync(order, snapshot);
                }

                break;
        }
    }

    private async Task ApplyToPendingOrderAsync(
        PaymentOrder order,
        PaymentOrderSnapshot snapshot,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        switch (snapshot.Status)
        {
            case PaymentGatewayStatus.Approved:
                order.Status = PaymentStatus.Aprobado;
                order.PaidAtUtc ??= nowUtc;
                order.RefundedAmount = Math.Clamp(snapshot.RefundedAmount, 0m, order.Amount);
                ApplyRefundSync(order, snapshot);
                foreach (var appointment in order.Appointments.Where(item => item.Status == AppointmentStatus.PendientePago))
                {
                    appointment.Status = AppointmentStatus.Programada;
                }

                break;

            case PaymentGatewayStatus.Rejected:
                CloseUnpaidOrder(order, PaymentStatus.Rechazado, nowUtc);
                break;

            case PaymentGatewayStatus.Canceled:
                CloseUnpaidOrder(order, PaymentStatus.Cancelado, nowUtc);
                break;

            case PaymentGatewayStatus.Expired:
                CloseUnpaidOrder(order, PaymentStatus.Expirado, nowUtc, "expired");
                break;

            case PaymentGatewayStatus.Refunded:
            case PaymentGatewayStatus.PartiallyRefunded:
                order.PaidAtUtc ??= nowUtc;
                order.RefundedAmount = snapshot.RefundedAmount > 0m
                    ? Math.Clamp(snapshot.RefundedAmount, 0m, order.Amount)
                    : order.Amount;
                ApplyRefundSync(order, snapshot);
                ReleaseHolds(order);
                break;

            default:
                if (nowUtc >= order.ExpiresAtUtc)
                {
                    CloseUnpaidOrder(order, PaymentStatus.Expirado, nowUtc, "expired");
                }

                break;
        }
    }

    private async Task RefundLatePaymentAsync(
        PaymentOrder order,
        PaymentOrderSnapshot snapshot,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var idempotencyKey = PaymentIdempotency.DeterministicKey($"late-refund:{order.Reference}");
        var refund = await RefundThroughProviderAsync(order, order.Amount, idempotencyKey, cancellationToken);

        order.PaidAtUtc ??= nowUtc;
        if (!string.IsNullOrWhiteSpace(snapshot.ProviderPaymentId))
        {
            order.ProviderPaymentId ??= snapshot.ProviderPaymentId;
        }

        order.RefundedAmount = order.Amount;
        order.Status = PaymentStatus.Reembolsado;
        order.Refunds.Add(new PaymentRefund
        {
            Amount = order.Amount,
            Reason = PaymentRules.LatePaymentReason,
            IdempotencyKey = idempotencyKey,
            ProviderRefundId = refund.ProviderRefundId,
            CreatedAtUtc = nowUtc
        });
    }

    private async Task<PaymentRefundResult> RefundThroughProviderAsync(
        PaymentOrder order,
        decimal amount,
        string idempotencyKey,
        CancellationToken cancellationToken)
    {
        var providerHandled =
            string.Equals(order.Provider, _gateway.Name, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(order.ProviderOrderId);

        if (!providerHandled)
        {
            // Datos semilla o antiguos sin orden real en el proveedor: devolución registrada localmente.
            return new PaymentRefundResult(
                null,
                amount,
                amount >= order.Amount - order.RefundedAmount
                    ? PaymentGatewayStatus.Refunded
                    : PaymentGatewayStatus.PartiallyRefunded);
        }

        var isTotal = order.RefundedAmount <= 0m && amount >= order.Amount;
        var request = new PaymentRefundRequest(
            order.ProviderOrderId!,
            amount,
            isTotal,
            isTotal ? null : order.ProviderPaymentId,
            idempotencyKey);

        return await _gateway.RefundAsync(request, cancellationToken);
    }

    private static void RecordRefund(
        PaymentOrder order,
        PaymentRefundResult refund,
        decimal amount,
        int? appointmentId,
        string reason,
        string idempotencyKey,
        DateTime nowUtc)
    {
        order.PaidAtUtc ??= nowUtc;
        order.RefundedAmount = Math.Min(order.Amount, order.RefundedAmount + amount);
        order.Status = order.RefundedAmount >= order.Amount
            ? PaymentStatus.Reembolsado
            : PaymentStatus.ReembolsoParcial;

        order.Refunds.Add(new PaymentRefund
        {
            AppointmentId = appointmentId,
            Amount = amount,
            Reason = reason,
            IdempotencyKey = idempotencyKey,
            ProviderRefundId = refund.ProviderRefundId,
            CreatedAtUtc = nowUtc
        });
    }

    private static void ApplyRefundSync(PaymentOrder order, PaymentOrderSnapshot snapshot)
    {
        if (snapshot.RefundedAmount > 0m)
        {
            order.RefundedAmount = Math.Max(order.RefundedAmount, Math.Clamp(snapshot.RefundedAmount, 0m, order.Amount));
        }

        if (order.HasApprovedPayment)
        {
            if (order.RefundedAmount >= order.Amount)
            {
                order.Status = PaymentStatus.Reembolsado;
            }
            else if (order.RefundedAmount > 0m)
            {
                order.Status = PaymentStatus.ReembolsoParcial;
            }
        }
    }

    private static void CloseUnpaidOrder(PaymentOrder order, PaymentStatus status, DateTime nowUtc, string? detail = null)
    {
        order.Status = status;
        order.LastSyncedAtUtc = nowUtc;
        if (!string.IsNullOrWhiteSpace(detail))
        {
            order.StatusDetail = detail;
        }

        ReleaseHolds(order);
    }

    private static void ReleaseHolds(PaymentOrder order)
    {
        foreach (var appointment in order.Appointments.Where(item => item.Status == AppointmentStatus.PendientePago))
        {
            appointment.Status = AppointmentStatus.Cancelada;
        }
    }

    private PaymentStatusDto ToStatusDto(PaymentOrder order, DateTime nowUtc)
    {
        var isExpiredOrClosed = order.Status != PaymentStatus.Pendiente || nowUtc >= order.ExpiresAtUtc;

        return new PaymentStatusDto(
            order.Id,
            order.Reference,
            order.Status.ToString(),
            order.Provider,
            order.Amount,
            order.RefundedAmount,
            order.NetPaidAmount,
            ToUtc(order.PaidAtUtc),
            ToUtc(order.ExpiresAtUtc),
            isExpiredOrClosed ? null : order.CheckoutUrl,
            order.StatusDetail,
            IsFakeProvider && string.Equals(order.Provider, PaymentGatewayNames.Fake, StringComparison.OrdinalIgnoreCase),
            order.Refunds
                .OrderBy(refund => refund.CreatedAtUtc)
                .Select(refund => new PaymentRefundDto(
                    refund.AppointmentId,
                    refund.Amount,
                    refund.Reason,
                    refund.ProviderRefundId,
                    ToUtc(refund.CreatedAtUtc)))
                .ToList(),
            order.Appointments
                .OrderBy(appointment => appointment.StartUtc)
                .Select(appointment => new PaymentAppointmentDto(
                    appointment.Id,
                    appointment.ServiceName,
                    appointment.ServicePrice,
                    ToUtc(appointment.StartUtc),
                    ToUtc(appointment.EndUtc),
                    appointment.Status.ToString()))
                .ToList());
    }

    private static DateTime? ToUtc(DateTime? value) =>
        value is null ? null : DateTime.SpecifyKind(value.Value, DateTimeKind.Utc);

    private static DateTime ToUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static string NewReference(DateTime nowUtc)
    {
        var random = Guid.NewGuid().ToString("N")[..16].ToUpperInvariant();
        return $"FM-{nowUtc:yyyyMMdd}-{random}";
    }

    private static bool TryParseOutcome(string? outcome, out PaymentSimulationOutcome parsed)
    {
        switch (outcome?.Trim().ToLowerInvariant())
        {
            case "approved":
                parsed = PaymentSimulationOutcome.Approved;
                return true;
            case "rejected":
                parsed = PaymentSimulationOutcome.Rejected;
                return true;
            case "pending":
                parsed = PaymentSimulationOutcome.Pending;
                return true;
            default:
                parsed = default;
                return false;
        }
    }
}
