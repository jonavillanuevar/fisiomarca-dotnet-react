namespace FisioMarca.Application.DTOs;

/// <summary>Datos para redirigir al cliente al checkout del proveedor tras crear la reserva.</summary>
public sealed record PaymentCheckoutDto(
    int PaymentOrderId,
    string Reference,
    string Status,
    decimal Amount,
    DateTime ExpiresAtUtc,
    string CheckoutUrl,
    string Provider);

public sealed record PaymentRefundDto(
    int? AppointmentId,
    decimal Amount,
    string Reason,
    string? ProviderRefundId,
    DateTime CreatedAtUtc);

public sealed record PaymentAppointmentDto(
    int Id,
    string ServiceName,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    string Status);

/// <summary>Estado completo de una orden de pago para la pantalla de resultado y el panel.</summary>
public sealed record PaymentStatusDto(
    int PaymentOrderId,
    string Reference,
    string Status,
    string Provider,
    decimal Amount,
    decimal RefundedAmount,
    decimal NetPaidAmount,
    DateTime? PaidAtUtc,
    DateTime ExpiresAtUtc,
    string? CheckoutUrl,
    string? StatusDetail,
    bool CanSimulate,
    IReadOnlyList<PaymentRefundDto> Refunds,
    IReadOnlyList<PaymentAppointmentDto> Appointments);
