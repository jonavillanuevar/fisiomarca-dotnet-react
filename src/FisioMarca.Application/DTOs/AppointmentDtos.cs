namespace FisioMarca.Application.DTOs;

/// <summary>Cita tal como se expone en la API, con el estado del pago asociado si existe.</summary>
public sealed record AppointmentDto(
    int Id,
    int ServiceId,
    string ServiceName,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    string Status,
    string? Notes,
    DateTime CreatedAtUtc,
    bool CanCancel,
    bool CanReschedule,
    string? PaymentReference,
    string? PaymentStatus,
    string? CheckoutUrl,
    DateTime? PaymentExpiresAtUtc,
    decimal? RefundedAmount);

/// <summary>Franja de 30 minutos de una fecha. State: available, occupied, past u outside.</summary>
public sealed record AvailabilitySlotDto(string StartTime, string EndTime, string State, bool Available);

/// <summary>Disponibilidad de una fecha para la lista de servicios seleccionada.</summary>
public sealed record AvailabilityDto(
    string Date,
    bool IsOpen,
    string? ClosedReason,
    string? ClosedMessage,
    int ServiceCount,
    int TotalDurationMinutes,
    IReadOnlyList<AvailabilitySlotDto> Slots);

/// <summary>
/// Resultado de crear una reserva (una o varias citas consecutivas). Las citas nacen como
/// PendientePago y Payment trae la referencia y la URL del checkout para completar el pago.
/// </summary>
public sealed record BookingResultDto(
    IReadOnlyList<AppointmentDto> Appointments,
    decimal TotalPrice,
    int TotalDurationMinutes,
    DateTime StartUtc,
    DateTime EndUtc,
    PaymentCheckoutDto? Payment);
