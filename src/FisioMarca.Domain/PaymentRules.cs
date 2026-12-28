namespace FisioMarca.Domain;

/// <summary>
/// Reglas de negocio de pagos: retención de la franja mientras se paga y política de reembolsos.
/// </summary>
public static class PaymentRules
{
    /// <summary>Minutos que una reserva sin pagar retiene su franja antes de liberarse.</summary>
    public const int HoldMinutes = 15;

    public const string ClientCancellationReason = "CancelacionCliente";
    public const string AdminCancellationReason = "CancelacionAdmin";
    public const string LatePaymentReason = "PagoTardio";

    public static readonly TimeSpan HoldDuration = TimeSpan.FromMinutes(HoldMinutes);

    public static DateTime GetHoldExpiresAt(DateTime createdAtUtc) => createdAtUtc.Add(HoldDuration);

    /// <summary>
    /// El cliente recibe reembolso automático si cancela con al menos 24 horas de anticipación;
    /// con menos de 24 horas puede cancelar, pero no se le devuelve el dinero.
    /// </summary>
    public static bool ClientCancellationRefunds(DateTime startUtc, DateTime nowUtc) =>
        BookingRules.MeetsClientNotice(startUtc, nowUtc);

    /// <summary>El administrador puede cancelar en cualquier momento y siempre se reembolsa.</summary>
    public static bool AdminCancellationRefunds => true;
}
