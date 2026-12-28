using FisioMarca.Domain;

namespace FisioMarca.Application.Admin;

/// <summary>Filtros ya normalizados para listar citas en el panel.</summary>
public sealed record AdminAppointmentCriteria(
    DateTime? StartUtc,
    DateTime? EndUtc,
    AppointmentStatus? Status,
    string? Search,
    int? ServiceId);

/// <summary>Cita con los datos del cliente necesarios en el panel y los reportes.</summary>
public sealed record AdminAppointmentRecord(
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
    AppointmentStatus Status,
    string? Notes,
    DateTime CreatedAtUtc,
    string? PaymentReference,
    PaymentStatus? PaymentStatus,
    decimal PaymentAmount,
    decimal RefundedAmount);

public interface IAdminAppointmentRepository
{
    Task<int> CountAsync(
        AdminAppointmentCriteria criteria,
        CancellationToken cancellationToken);

    /// <summary>Si skip/take son null devuelve todas las citas filtradas (usado por las exportaciones).</summary>
    Task<IReadOnlyList<AdminAppointmentRecord>> SearchAsync(
        AdminAppointmentCriteria criteria,
        int? skip,
        int? take,
        CancellationToken cancellationToken);
}
