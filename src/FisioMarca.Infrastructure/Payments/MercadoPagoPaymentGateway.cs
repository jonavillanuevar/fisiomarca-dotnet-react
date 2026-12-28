using System.Globalization;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using FisioMarca.Application.Payments;
using Microsoft.Extensions.Logging;

namespace FisioMarca.Infrastructure.Payments;

/// <summary>
/// Cliente HTTP de Mercado Pago (Checkout Pro con API de Orders):
/// crea la orden (POST /v1/orders), consulta su estado real (GET /v1/orders/{id}) y
/// solicita reembolsos totales o parciales (POST /v1/orders/{id}/refund).
/// </summary>
public sealed class MercadoPagoPaymentGateway : IPaymentGateway
{
    private readonly HttpClient _httpClient;
    private readonly MercadoPagoOptions _options;
    private readonly ILogger<MercadoPagoPaymentGateway> _logger;

    public MercadoPagoPaymentGateway(
        HttpClient httpClient,
        MercadoPagoOptions options,
        ILogger<MercadoPagoPaymentGateway> logger)
    {
        _httpClient = httpClient;
        _options = options;
        _logger = logger;
    }

    public string Name => PaymentGatewayNames.MercadoPago;

    public async Task<PaymentOrderCreation> CreateOrderAsync(
        PaymentOrderRequest request,
        CancellationToken cancellationToken)
    {
        var holdMinutes = Math.Max(1, (int)Math.Ceiling(request.HoldDuration.TotalMinutes));
        var payload = new
        {
            type = "online",
            processing_mode = "manual",
            external_reference = request.Reference,
            total_amount = FormatMoney(request.Amount),
            description = $"Reserva FisioMarca {request.Reference}",
            expiration_time = $"PT{holdMinutes}M",
            payer = new { email = request.PayerEmail },
            items = request.Items
                .Select(item => new
                {
                    title = Truncate(item.Title, 256),
                    quantity = item.Quantity,
                    unit_price = FormatMoney(item.UnitPrice)
                })
                .ToArray(),
            config = new
            {
                online = new
                {
                    success_url = request.SuccessUrl,
                    failure_url = request.FailureUrl,
                    pending_url = request.PendingUrl,
                    auto_return = "approved"
                }
            }
        };

        using var message = CreateRequest(HttpMethod.Post, "/v1/orders", request.IdempotencyKey);
        message.Content = JsonBody(payload);
        using var document = await SendAsync(message, "crear la orden de pago", cancellationToken);
        var root = document.RootElement;

        var providerOrderId = GetString(root, "id");
        var checkoutUrl = GetString(root, "checkout_url");
        if (string.IsNullOrWhiteSpace(providerOrderId) || string.IsNullOrWhiteSpace(checkoutUrl))
        {
            throw new PaymentGatewayUnavailableException(
                "Mercado Pago no devolvió los datos de la orden (id y checkout_url).");
        }

        return new PaymentOrderCreation(
            providerOrderId,
            checkoutUrl,
            MapStatus(GetString(root, "status"), GetString(root, "status_detail")));
    }

    public async Task<PaymentOrderSnapshot> GetOrderAsync(string providerOrderId, CancellationToken cancellationToken)
    {
        using var message = CreateRequest(
            HttpMethod.Get,
            $"/v1/orders/{Uri.EscapeDataString(providerOrderId)}",
            idempotencyKey: null);
        using var document = await SendAsync(message, "consultar la orden de pago", cancellationToken);
        return ParseSnapshot(document.RootElement, providerOrderId);
    }

    public async Task<PaymentRefundResult> RefundAsync(
        PaymentRefundRequest request,
        CancellationToken cancellationToken)
    {
        string? body = null;
        if (!request.IsTotal)
        {
            if (string.IsNullOrWhiteSpace(request.ProviderPaymentId))
            {
                throw new PaymentGatewayUnavailableException(
                    "No se identificó la transacción de pago para hacer el reembolso parcial.");
            }

            body = JsonSerializer.Serialize(new
            {
                transactions = new[]
                {
                    new
                    {
                        id = request.ProviderPaymentId,
                        amount = FormatMoney(request.Amount)
                    }
                }
            });
        }

        using var message = CreateRequest(
            HttpMethod.Post,
            $"/v1/orders/{Uri.EscapeDataString(request.ProviderOrderId)}/refund",
            request.IdempotencyKey);
        if (body is not null)
        {
            message.Content = new StringContent(body, Encoding.UTF8, "application/json");
        }

        using var document = await SendAsync(message, "reembolsar la orden de pago", cancellationToken);
        var root = document.RootElement;
        var status = MapStatus(GetString(root, "status"), GetString(root, "status_detail"));
        // La API de Orders responde con la orden completa (su "id" es el de la orden); el id del
        // reembolso vive en transactions.refunds[]. Solo si la respuesta es el reembolso mismo
        // (sin transactions) se usa su "id" raíz.
        var refundId = FindLastRefundId(root) ?? GetString(root, "id");

        return new PaymentRefundResult(refundId, request.Amount, status);
    }

    private PaymentOrderSnapshot ParseSnapshot(JsonElement root, string providerOrderId)
    {
        var statusText = GetString(root, "status");
        var detail = GetString(root, "status_detail");
        var status = MapStatus(statusText, detail);

        var totalPaid = GetDecimal(root, "total_paid_amount") ?? 0m;
        var totalAmount = GetDecimal(root, "total_amount") ?? 0m;
        var paidFromPayments = 0m;
        var refunded = 0m;
        string? approvedPaymentId = null;

        if (root.TryGetProperty("transactions", out var transactions) &&
            transactions.ValueKind == JsonValueKind.Object)
        {
            if (transactions.TryGetProperty("payments", out var payments) &&
                payments.ValueKind == JsonValueKind.Array)
            {
                foreach (var payment in payments.EnumerateArray())
                {
                    var paymentId = GetString(payment, "id");
                    if (string.IsNullOrWhiteSpace(paymentId))
                    {
                        continue;
                    }

                    // En la API de Orders un cobro aprobado figura como status "processed"
                    // (status_detail "accredited"), no como "approved". Los intentos fallidos
                    // ("failed"/"rejected_by_issuer") no deben guardarse como pago de la orden:
                    // el comprador puede reintentar con otra tarjeta sobre la misma orden.
                    var paymentState = MapStatus(
                        GetString(payment, "status"),
                        GetString(payment, "status_detail"));
                    if (paymentState == PaymentGatewayStatus.Approved)
                    {
                        approvedPaymentId ??= paymentId;
                        paidFromPayments += GetDecimal(payment, "paid_amount")
                                            ?? GetDecimal(payment, "amount")
                                            ?? 0m;
                    }
                }
            }

            if (transactions.TryGetProperty("refunds", out var refunds) &&
                refunds.ValueKind == JsonValueKind.Array)
            {
                foreach (var refund in refunds.EnumerateArray())
                {
                    if (IsFailedRefund(refund))
                    {
                        continue;
                    }

                    refunded += GetDecimal(refund, "amount") ?? 0m;
                }
            }
        }

        var paidAmount = Math.Max(totalPaid, paidFromPayments);
        if (paidAmount <= 0m && status is PaymentGatewayStatus.Approved or PaymentGatewayStatus.Refunded or PaymentGatewayStatus.PartiallyRefunded)
        {
            paidAmount = totalAmount;
        }

        if (status == PaymentGatewayStatus.Refunded && refunded <= 0m && paidAmount > 0m)
        {
            refunded = paidAmount;
        }

        refunded = Math.Clamp(refunded, 0m, paidAmount);
        return new PaymentOrderSnapshot(
            providerOrderId,
            status,
            paidAmount,
            refunded,
            approvedPaymentId,
            detail);
    }

    private HttpRequestMessage CreateRequest(HttpMethod method, string path, string? idempotencyKey)
    {
        var request = new HttpRequestMessage(method, path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.AccessToken);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        if (!string.IsNullOrWhiteSpace(idempotencyKey))
        {
            request.Headers.TryAddWithoutValidation("X-Idempotency-Key", idempotencyKey);
        }

        return request;
    }

    private async Task<JsonDocument> SendAsync(
        HttpRequestMessage request,
        string action,
        CancellationToken cancellationToken)
    {
        HttpResponseMessage response;
        try
        {
            response = await _httpClient.SendAsync(request, cancellationToken);
        }
        catch (HttpRequestException exception)
        {
            _logger.LogWarning(exception, "No se pudo conectar con Mercado Pago para {Action}.", action);
            throw new PaymentGatewayUnavailableException("No se pudo conectar con Mercado Pago.", exception);
        }
        catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(exception, "Tiempo de espera agotado con Mercado Pago para {Action}.", action);
            throw new PaymentGatewayUnavailableException("Mercado Pago no respondió a tiempo.", exception);
        }

        using (response)
        {
            var content = await response.Content.ReadAsStringAsync(cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorCode = TryReadErrorCode(content);
                _logger.LogWarning(
                    "Mercado Pago respondió {StatusCode} al {Action} ({ErrorCode}).",
                    (int)response.StatusCode,
                    action,
                    errorCode ?? "sin_codigo");
                throw new PaymentGatewayUnavailableException(BuildErrorMessage(errorCode, action));
            }

            try
            {
                return JsonDocument.Parse(string.IsNullOrWhiteSpace(content) ? "{}" : content);
            }
            catch (JsonException exception)
            {
                throw new PaymentGatewayUnavailableException(
                    "Mercado Pago devolvió una respuesta que no se pudo interpretar.",
                    exception);
            }
        }
    }

    private static string BuildErrorMessage(string? errorCode, string action)
    {
        return errorCode switch
        {
            "refund_amount_exceeds" => "El monto del reembolso supera lo cobrado en Mercado Pago.",
            "order_already_refunded" => "La orden ya fue reembolsada en Mercado Pago.",
            "cannot_refund_order" => "Mercado Pago no permite reembolsar esta orden en su estado actual.",
            "transaction_not_found" => "Mercado Pago no encontró la transacción para reembolsar.",
            _ => $"Mercado Pago rechazó la operación para {action}."
        };
    }

    private static string? TryReadErrorCode(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
        {
            return null;
        }

        try
        {
            using var document = JsonDocument.Parse(content);
            var root = document.RootElement;
            return GetString(root, "error") ?? GetString(root, "code") ?? GetString(root, "message");
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static string? FindLastRefundId(JsonElement root)
    {
        if (!root.TryGetProperty("transactions", out var transactions) ||
            transactions.ValueKind != JsonValueKind.Object ||
            !transactions.TryGetProperty("refunds", out var refunds) ||
            refunds.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        string? last = null;
        foreach (var refund in refunds.EnumerateArray())
        {
            if (IsFailedRefund(refund))
            {
                continue;
            }

            last = GetString(refund, "id") ?? last;
        }

        return last;
    }

    /// <summary>Los reembolsos rechazados o cancelados no descuentan dinero devuelto.</summary>
    private static bool IsFailedRefund(JsonElement refund)
    {
        var status = GetString(refund, "status")?.Trim().ToLowerInvariant();
        return status is "rejected" or "cancelled" or "canceled" or "failed";
    }

    /// <summary>Traduce los estados de Orders API a los estados normalizados de la aplicación.</summary>
    private static PaymentGatewayStatus MapStatus(string? status, string? detail)
    {
        var normalizedStatus = status?.Trim().ToLowerInvariant();
        var normalizedDetail = detail?.Trim().ToLowerInvariant();

        if (normalizedDetail == "refunded" || normalizedStatus == "refunded")
        {
            return PaymentGatewayStatus.Refunded;
        }

        if (normalizedDetail == "partially_refunded" || normalizedStatus == "partially_refunded")
        {
            return PaymentGatewayStatus.PartiallyRefunded;
        }

        return normalizedStatus switch
        {
            "processed" => normalizedDetail switch
            {
                "waiting_payment" or "pending_review_manual" or "pending_contingency" => PaymentGatewayStatus.Pending,
                _ => PaymentGatewayStatus.Approved
            },
            "failed" => PaymentGatewayStatus.Rejected,
            "canceled" => PaymentGatewayStatus.Canceled,
            "expired" => PaymentGatewayStatus.Expired,
            "charged_back" => PaymentGatewayStatus.Refunded,
            _ => PaymentGatewayStatus.Pending
        };
    }

    private static string FormatMoney(decimal value) =>
        value.ToString("0.00", CultureInfo.InvariantCulture);

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];

    private static StringContent JsonBody(object payload) =>
        new(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

    private static string? GetString(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object ||
            !element.TryGetProperty(propertyName, out var value))
        {
            return null;
        }

        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString(),
            JsonValueKind.Number => value.GetRawText(),
            _ => null
        };
    }

    private static decimal? GetDecimal(JsonElement element, string propertyName)
    {
        if (element.ValueKind != JsonValueKind.Object ||
            !element.TryGetProperty(propertyName, out var value))
        {
            return null;
        }

        return value.ValueKind switch
        {
            JsonValueKind.Number when value.TryGetDecimal(out var number) => number,
            JsonValueKind.String when decimal.TryParse(
                value.GetString(),
                NumberStyles.Number,
                CultureInfo.InvariantCulture,
                out var parsed) => parsed,
            _ => null
        };
    }
}
