using System.Security.Claims;
using System.Text.Json;
using FisioMarca.Api.Contracts;
using FisioMarca.Api.Security;
using FisioMarca.Application.DTOs;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>
/// Pagos en línea: estado de una orden (para la pantalla de resultado y el panel), simulación
/// con el proveedor Fake (solo desarrollo/E2E) y webhook firmado de Mercado Pago.
/// </summary>
[ApiController]
[Route("api/payments")]
[Authorize]
public sealed class PaymentsController : ControllerBase
{
    private readonly PaymentService _paymentService;

    public PaymentsController(PaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    /// <summary>Estado actual de la orden; el cliente solo ve las suyas y el admin todas.</summary>
    [HttpGet("{reference}")]
    [ProducesResponseType<PaymentStatusDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetStatus(string reference, CancellationToken cancellationToken)
    {
        var result = await _paymentService.GetStatusAsync(CurrentUserId, IsAdmin, reference, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    /// <summary>Solo con el proveedor Fake: simula aprobar, rechazar o dejar pendiente el pago.</summary>
    [HttpPost("{reference}/simulate")]
    [ProducesResponseType<PaymentStatusDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Simulate(
        string reference,
        SimulatePaymentRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _paymentService.SimulateAsync(
            CurrentUserId,
            IsAdmin,
            reference,
            request.Outcome,
            cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    /// <summary>
    /// Notificación de Mercado Pago (tópico orders). Se valida la firma x-signature y el estado
    /// real se confirma consultando GET /v1/orders/{id}; siempre se responde rápido.
    /// </summary>
    [HttpPost("webhook")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Webhook(CancellationToken cancellationToken)
    {
        var dataId = Request.Query["data.id"].FirstOrDefault();
        var eventType = Request.Query["type"].FirstOrDefault() ?? Request.Query["topic"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(dataId))
        {
            (dataId, eventType) = await TryReadWebhookBodyAsync(eventType, cancellationToken);
        }

        var outcome = await _paymentService.ProcessWebhookAsync(
            dataId,
            eventType,
            Request.Headers["x-signature"].FirstOrDefault(),
            Request.Headers["x-request-id"].FirstOrDefault(),
            cancellationToken);

        return outcome switch
        {
            PaymentWebhookOutcome.InvalidSignature => Unauthorized(new { message = "Firma de notificación inválida." }),
            PaymentWebhookOutcome.ProviderUnavailable => StatusCode(
                StatusCodes.Status503ServiceUnavailable,
                new { message = "No se pudo confirmar la orden con el proveedor de pagos." }),
            _ => Ok(new { received = true })
        };
    }

    private bool IsAdmin => User.IsInRole(AppRoles.Admin);

    private string CurrentUserId => User.FindFirstValue("sub") ?? string.Empty;

    private async Task<(string? DataId, string? EventType)> TryReadWebhookBodyAsync(
        string? eventType,
        CancellationToken cancellationToken)
    {
        if (Request.ContentLength is null or 0)
        {
            return (null, eventType);
        }

        try
        {
            using var document = await JsonDocument.ParseAsync(Request.Body, cancellationToken: cancellationToken);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return (null, eventType);
            }

            string? dataId = null;
            if (root.TryGetProperty("data", out var data) &&
                data.ValueKind == JsonValueKind.Object &&
                data.TryGetProperty("id", out var id))
            {
                dataId = id.ValueKind == JsonValueKind.String ? id.GetString() : id.GetRawText();
            }

            if (string.IsNullOrWhiteSpace(eventType) &&
                root.TryGetProperty("type", out var type) &&
                type.ValueKind == JsonValueKind.String)
            {
                eventType = type.GetString();
            }

            return (dataId, eventType);
        }
        catch (JsonException)
        {
            return (null, eventType);
        }
    }
}
