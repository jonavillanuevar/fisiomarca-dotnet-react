namespace FisioMarca.Application.DTOs;

/// <summary>Cita del panel con datos del cliente y acciones permitidas para el administrador.</summary>
public sealed record AdminAppointmentDto(
    int Id,
    string ClientId,
    string ClientName,
    string ClientEmail,
    string? ClientPhone,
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
    bool CanAttend,
    string? PaymentReference,
    string? PaymentStatus,
    decimal RefundedAmount);

public sealed record AdminAppointmentListDto(
    string From,
    string To,
    IReadOnlyList<AdminAppointmentDto> Appointments,
    int Page,
    int PageSize,
    int TotalItems,
    int TotalPages);

/// <summary>Fila ya formateada en hora de Lima para los reportes PDF/Excel.</summary>
public sealed record AdminAppointmentExportRow(
    string Date,
    string TimeRange,
    string ClientName,
    string ClientEmail,
    string ClientPhone,
    string ServiceName,
    string Status,
    string Price,
    string Notes);

/// <summary>Datos completos de un reporte de reservas (resumen + filas), independiente del formato.</summary>
public sealed record AdminAppointmentsExport(
    string From,
    string To,
    string GeneratedAt,
    string FiltersSummary,
    int Total,
    int Scheduled,
    int Attended,
    int Cancelled,
    string CancellationRate,
    string Revenue,
    string Collected,
    IReadOnlyList<AdminAppointmentExportRow> Rows);
