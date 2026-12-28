using FisioMarca.Domain;

namespace FisioMarca.Application.Payments;

/// <summary>Configuración de pagos: proveedor activo, retención de franja y URL pública del frontend.</summary>
public sealed class PaymentOptions
{
    public string Provider { get; init; } = PaymentGatewayNames.Fake;

    public int HoldMinutes { get; init; } = PaymentRules.HoldMinutes;

    public string FrontendUrl { get; init; } = "http://localhost:5173";

    public int ExpirationCheckIntervalSeconds { get; init; } = 30;
}
