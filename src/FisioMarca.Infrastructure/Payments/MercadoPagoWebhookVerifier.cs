using System.Security.Cryptography;
using System.Text;
using FisioMarca.Application.Payments;

namespace FisioMarca.Infrastructure.Payments;

/// <summary>Configuración del proveedor Mercado Pago (Checkout Pro con API de Orders).</summary>
public sealed class MercadoPagoOptions
{
    public string AccessToken { get; init; } = string.Empty;

    public string WebhookSecret { get; init; } = string.Empty;

    public string BaseUrl { get; init; } = "https://api.mercadopago.com";
}

/// <summary>
/// Valida la cabecera x-signature de las notificaciones de Mercado Pago:
/// manifest = "id:&lt;data.id en minúsculas&gt;;request-id:&lt;x-request-id&gt;;ts:&lt;ts&gt;;"
/// (se omiten las partes ausentes) y HMAC-SHA256 hexadecimal con la clave secreta del webhook.
/// </summary>
public sealed class MercadoPagoWebhookVerifier : IPaymentWebhookVerifier
{
    private readonly MercadoPagoOptions _options;

    public MercadoPagoWebhookVerifier(MercadoPagoOptions options)
    {
        _options = options;
    }

    public bool IsValid(string dataId, string? signatureHeader, string? requestId)
    {
        var secret = _options.WebhookSecret;
        if (string.IsNullOrWhiteSpace(secret) ||
            string.IsNullOrWhiteSpace(dataId) ||
            string.IsNullOrWhiteSpace(signatureHeader))
        {
            return false;
        }

        string? ts = null;
        string? v1 = null;
        foreach (var part in signatureHeader.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var separator = part.IndexOf('=');
            if (separator <= 0)
            {
                continue;
            }

            var key = part[..separator].Trim();
            var value = part[(separator + 1)..].Trim();
            if (key.Equals("ts", StringComparison.OrdinalIgnoreCase))
            {
                ts = value;
            }
            else if (key.Equals("v1", StringComparison.OrdinalIgnoreCase))
            {
                v1 = value;
            }
        }

        if (string.IsNullOrWhiteSpace(ts) || string.IsNullOrWhiteSpace(v1))
        {
            return false;
        }

        var parts = new List<string> { $"id:{dataId.Trim().ToLowerInvariant()}" };
        if (!string.IsNullOrWhiteSpace(requestId))
        {
            parts.Add($"request-id:{requestId.Trim()}");
        }

        parts.Add($"ts:{ts}");
        var manifest = string.Join(';', parts) + ";";

        var expected = Convert.ToHexString(
            HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(manifest)));
        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        var providedBytes = Encoding.UTF8.GetBytes(v1.ToUpperInvariant());

        return expectedBytes.Length == providedBytes.Length &&
               CryptographicOperations.FixedTimeEquals(expectedBytes, providedBytes);
    }
}
