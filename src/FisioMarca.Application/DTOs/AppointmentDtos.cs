namespace FisioMarca.Application.DTOs;

/// <summary>Cita tal como se expone en la API.</summary>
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
    bool CanReschedule);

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

/// <summary>Resultado de crear una reserva (una o varias citas consecutivas).</summary>
public sealed record BookingResultDto(
    IReadOnlyList<AppointmentDto> Appointments,
    decimal TotalPrice,
    int TotalDurationMinutes,
    DateTime StartUtc,
    DateTime EndUtc);
