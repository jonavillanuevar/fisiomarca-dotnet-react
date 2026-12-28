namespace FisioMarca.Application.Payments;

/// <summary>Nombres de proveedores de pago que entiende la aplicación.</summary>
public static class PaymentGatewayNames
{
    public const string Fake = "Fake";
    public const string MercadoPago = "MercadoPago";

    /// <summary>Proveedor ficticio de los datos semilla (no cobra ni devuelve dinero real).</summary>
    public const string Demo = "Demo";
}

/// <summary>Estado normalizado de una orden, independiente del proveedor.</summary>
public enum PaymentGatewayStatus
{
    Pending,
    Approved,
    Rejected,
    Canceled,
    Expired,
    Refunded,
    PartiallyRefunded
}

public sealed record PaymentItemRequest(string Title, decimal UnitPrice, int Quantity, string? ExternalCode);

public sealed record PaymentOrderRequest(
    string Reference,
    decimal Amount,
    string PayerEmail,
    string? PayerName,
    IReadOnlyList<PaymentItemRequest> Items,
    string IdempotencyKey,
    string CheckoutUrl,
    string SuccessUrl,
    string FailureUrl,
    string PendingUrl,
    TimeSpan HoldDuration);

public sealed record PaymentOrderCreation(string ProviderOrderId, string CheckoutUrl, PaymentGatewayStatus Status);

public sealed record PaymentOrderSnapshot(
    string ProviderOrderId,
    PaymentGatewayStatus Status,
    decimal PaidAmount,
    decimal RefundedAmount,
    string? ProviderPaymentId,
    string? StatusDetail);

public sealed record PaymentRefundRequest(
    string ProviderOrderId,
    decimal Amount,
    bool IsTotal,
    string? ProviderPaymentId,
    string IdempotencyKey);

public sealed record PaymentRefundResult(string? ProviderRefundId, decimal Amount, PaymentGatewayStatus Status);

/// <summary>Puerto hacia la pasarela de pagos (Fake en tests/desarrollo, Mercado Pago en real).</summary>
public interface IPaymentGateway
{
    string Name { get; }

    Task<PaymentOrderCreation> CreateOrderAsync(PaymentOrderRequest request, CancellationToken cancellationToken);

    Task<PaymentOrderSnapshot> GetOrderAsync(string providerOrderId, CancellationToken cancellationToken);

    Task<PaymentRefundResult> RefundAsync(PaymentRefundRequest request, CancellationToken cancellationToken);
}

public enum PaymentWebhookOutcome
{
    Ignored,
    InvalidSignature,
    Processed,
    OrderNotFound,
    ProviderUnavailable
}

public enum PaymentSimulationOutcome
{
    Approved,
    Rejected,
    Pending
}

/// <summary>Solo lo implementa la pasarela Fake para pruebas manuales, E2E y desarrollo sin internet.</summary>
public interface IPaymentSimulator
{
    Task SimulateAsync(string providerOrderId, PaymentSimulationOutcome outcome, CancellationToken cancellationToken);
}

/// <summary>El proveedor no respondió o rechazó la operación; el caso de uso lo traduce a un error controlado.</summary>
public sealed class PaymentGatewayUnavailableException : Exception
{
    public PaymentGatewayUnavailableException(string message) : base(message)
    {
    }

    public PaymentGatewayUnavailableException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
