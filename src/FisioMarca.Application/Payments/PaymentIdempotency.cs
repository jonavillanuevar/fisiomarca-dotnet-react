using System.Security.Cryptography;
using System.Text;

namespace FisioMarca.Application.Payments;

/// <summary>Claves de idempotencia enviadas al proveedor (formato UUID v4 / GUID estándar).</summary>
public static class PaymentIdempotency
{
    public static string NewKey() => Guid.NewGuid().ToString("D");

    /// <summary>Clave estable para reintentos de una misma operación (por ejemplo, un reembolso).</summary>
    public static string DeterministicKey(string seed)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(seed));
        return new Guid(hash.AsSpan(0, 16)).ToString("D");
    }
}

/// <summary>Valida la firma de las notificaciones (webhook) del proveedor de pagos.</summary>
public interface IPaymentWebhookVerifier
{
    bool IsValid(string dataId, string? signatureHeader, string? requestId);
}
