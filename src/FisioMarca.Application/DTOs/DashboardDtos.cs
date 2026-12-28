namespace FisioMarca.Application.DTOs;

/// <summary>Resumen del dashboard de administración para un rango de fechas en hora de Lima.</summary>
public sealed record DashboardDto(
    string From,
    string To,
    string CalendarMonth,
    DashboardSummaryDto Summary,
    IReadOnlyList<DashboardDayDto> BookingsByDay,
    IReadOnlyList<DashboardTopServiceDto> TopServices,
    IReadOnlyList<DashboardUpcomingAppointmentDto> UpcomingNext24Hours,
    IReadOnlyList<DashboardDayDto> Calendar,
    IReadOnlyList<DashboardCalendarEventDto> CalendarEvents);

public sealed record DashboardCalendarEventDto(
    int Id,
    string ServiceName,
    string ClientName,
    string? ClientPhone,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    string Status,
    string? Notes);

public sealed record DashboardSummaryDto(
    int TotalAppointments,
    int Scheduled,
    int Attended,
    int Cancelled,
    decimal CancellationRate,
    decimal Revenue,
    decimal Collected);

/// <summary>Conteo de citas de un día por estado.</summary>
public sealed record DashboardDayDto(
    string Date,
    int Total,
    int Scheduled,
    int Attended,
    int Cancelled);

public sealed record DashboardTopServiceDto(
    int ServiceId,
    string ServiceName,
    int Total,
    int Attended,
    decimal Revenue);

public sealed record DashboardUpcomingAppointmentDto(
    int Id,
    string ServiceName,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    string Status,
    string ClientName,
    string? ClientPhone);
