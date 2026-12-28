using System.Collections.Concurrent;
using FisioMarca.Application.Payments;

namespace FisioMarca.Infrastructure.Payments;

/// <summary>
/// Pasarela de pruebas/desarrollo sin internet. Simula el checkout con la URL de resultado del
/// frontend y permite aprobar, rechazar o dejar pendiente una orden mediante el endpoint de
/// simulación (solo disponible cuando el proveedor activo es Fake).
/// </summary>
public sealed class FakePaymentGateway : IPaymentGateway, IPaymentSimulator
{
    private readonly ConcurrentDictionary<string, FakeOrder> _orders = new(StringComparer.Ordinal);

    public string Name => PaymentGatewayNames.Fake;

    public Task<PaymentOrderCreation> CreateOrderAsync(PaymentOrderRequest request, CancellationToken cancellationToken)
    {
        var orderId = $"FAKE-{Guid.NewGuid():N}";
        _orders[orderId] = new FakeOrder(request.Amount);
        return Task.FromResult(new PaymentOrderCreation(orderId, request.CheckoutUrl, PaymentGatewayStatus.Pending));
    }

    public Task<PaymentOrderSnapshot> GetOrderAsync(string providerOrderId, CancellationToken cancellationToken)
    {
        if (!_orders.TryGetValue(providerOrderId, out var order))
        {
            // Tras un reinicio del proceso se pierde la simulación en memoria: la orden sigue
            // pendiente hasta que el cliente la reintente o venza la retención.
            return Task.FromResult(new PaymentOrderSnapshot(
                providerOrderId,
                PaymentGatewayStatus.Pending,
                0m,
                0m,
                null,
                "waiting_payment"));
        }

        lock (order)
        {
            return Task.FromResult(order.ToSnapshot(providerOrderId));
        }
    }

    public Task SimulateAsync(string providerOrderId, PaymentSimulationOutcome outcome, CancellationToken cancellationToken)
    {
        if (!_orders.TryGetValue(providerOrderId, out var order))
        {
            return Task.CompletedTask;
        }

        lock (order)
        {
            if (order.Status != PaymentGatewayStatus.Pending)
            {
                return Task.CompletedTask;
            }

            switch (outcome)
            {
                case PaymentSimulationOutcome.Approved:
                    order.Status = PaymentGatewayStatus.Approved;
                    order.PaidAmount = order.Amount;
                    order.PaymentId = $"FAKEPAY-{Guid.NewGuid():N}";
                    order.Detail = "accredited";
                    break;

                case PaymentSimulationOutcome.Rejected:
                    order.Status = PaymentGatewayStatus.Rejected;
                    order.Detail = "rejected_by_issuer";
                    break;

                case PaymentSimulationOutcome.Pending:
                    order.Detail = "pending_review_manual";
                    break;
            }
        }

        return Task.CompletedTask;
    }

    public Task<PaymentRefundResult> RefundAsync(PaymentRefundRequest request, CancellationToken cancellationToken)
    {
        if (!_orders.TryGetValue(request.ProviderOrderId, out var order))
        {
            throw new PaymentGatewayUnavailableException(
                "La orden de prueba ya no existe en memoria; no se pudo simular la devolución.");
        }

        lock (order)
        {
            if (order.RefundsByKey.TryGetValue(request.IdempotencyKey, out var existingRefundId))
            {
                return Task.FromResult(new PaymentRefundResult(existingRefundId, request.Amount, order.Status));
            }

            if (!order.IsPaid)
            {
                throw new PaymentGatewayUnavailableException("La orden de prueba no tiene un pago aprobado para devolver.");
            }

            var remaining = order.PaidAmount - order.RefundedAmount;
            if (request.Amount <= 0m || request.Amount > remaining + 0.0001m)
            {
                throw new PaymentGatewayUnavailableException("El monto de la devolución supera lo cobrado.");
            }

            var refundId = $"FAKEREF-{Guid.NewGuid():N}";
            order.RefundedAmount += request.Amount;
            order.RefundsByKey[request.IdempotencyKey] = refundId;
            order.Status = order.RefundedAmount >= order.PaidAmount
                ? PaymentGatewayStatus.Refunded
                : PaymentGatewayStatus.PartiallyRefunded;
            order.Detail = order.Status == PaymentGatewayStatus.Refunded ? "refunded" : "partially_refunded";

            return Task.FromResult(new PaymentRefundResult(refundId, request.Amount, order.Status));
        }
    }

    private sealed class FakeOrder
    {
        public FakeOrder(decimal amount)
        {
            Amount = amount;
        }

        public decimal Amount { get; }

        public PaymentGatewayStatus Status { get; set; } = PaymentGatewayStatus.Pending;

        public decimal PaidAmount { get; set; }

        public decimal RefundedAmount { get; set; }

        public string? PaymentId { get; set; }

        public string? Detail { get; set; } = "waiting_payment";

        public Dictionary<string, string> RefundsByKey { get; } = new(StringComparer.Ordinal);

        public bool IsPaid => Status is PaymentGatewayStatus.Approved
            or PaymentGatewayStatus.PartiallyRefunded
            or PaymentGatewayStatus.Refunded;

        public PaymentOrderSnapshot ToSnapshot(string orderId) => new(
            orderId,
            Status,
            PaidAmount,
            RefundedAmount,
            PaymentId,
            Detail);
    }
}
