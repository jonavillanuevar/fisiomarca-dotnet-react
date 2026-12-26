using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Admin;

/// <summary>Lecturas de citas que necesita el dashboard, sin exponer EF Core a Application.</summary>
public interface IDashboardRepository
{
    Task<IReadOnlyList<Appointment>> GetByRangeAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<DashboardUpcomingRecord>> GetUpcomingAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<DashboardAgendaRecord>> GetAgendaAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken);
}

/// <summary>Cita del mes para el calendario, con cliente y notas para el modal de detalle.</summary>
public sealed record DashboardAgendaRecord(
    int Id,
    string ServiceName,
    string ClientName,
    string? ClientPhone,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    AppointmentStatus Status,
    string? Notes);

/// <summary>Cita próxima con los datos mínimos del cliente para el panel.</summary>
public sealed record DashboardUpcomingRecord(
    int Id,
    string ServiceName,
    decimal ServicePrice,
    DateTime StartUtc,
    DateTime EndUtc,
    AppointmentStatus Status,
    string ClientName,
    string? ClientPhone);
