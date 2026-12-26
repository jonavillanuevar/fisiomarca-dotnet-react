namespace FisioMarca.Application.DTOs;

/// <summary>Cliente con métricas de sus citas para el panel de administración.</summary>
public sealed record AdminClientDto(
    string Id,
    string FullName,
    string Email,
    string? Phone,
    int TotalAppointments,
    int Scheduled,
    int Attended,
    int Cancelled,
    decimal Revenue,
    DateTime? NextAppointmentUtc,
    DateTime? LastAppointmentUtc);
