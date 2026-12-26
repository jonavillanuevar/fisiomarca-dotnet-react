using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Bookings;

/// <summary>
/// Acceso a citas, feriados y servicios activos para la agenda.
/// La implementación real (EF Core + SQL Server) vive en Infrastructure.
/// </summary>
public interface IAppointmentRepository
{
    /// <summary>Servicios activos (y de categoría activa o sin categoría) cuyo id está en la lista.</summary>
    Task<IReadOnlyList<Service>> GetActiveServicesAsync(IReadOnlyCollection<int> serviceIds, CancellationToken cancellationToken);

    Task<Holiday?> GetHolidayAsync(DateOnly date, CancellationToken cancellationToken);

    /// <summary>Citas no canceladas que solapan el rango indicado (opcionalmente excluyendo una cita).</summary>
    Task<IReadOnlyList<Appointment>> GetOccupiedForRangeAsync(
        DateTime startUtc,
        DateTime endUtc,
        int? excludeAppointmentId,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<Appointment>> GetByUserAsync(string userId, CancellationToken cancellationToken);

    Task<Appointment?> GetByIdAsync(int appointmentId, CancellationToken cancellationToken);

    void AddRange(IEnumerable<Appointment> appointments);

    Task SaveChangesAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Ejecuta una operación de agenda con un bloqueo exclusivo en base de datos
    /// (transacción + sp_getapplock) para evitar reservas simultáneas en la misma franja.
    /// </summary>
    Task<T> WithExclusiveBookingLockAsync<T>(
        Func<CancellationToken, Task<T>> action,
        CancellationToken cancellationToken);
}
