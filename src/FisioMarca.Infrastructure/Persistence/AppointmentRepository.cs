using FisioMarca.Application.Bookings;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Implementación EF Core de la agenda: citas, feriados y bloqueo exclusivo de reservas.</summary>
public sealed class AppointmentRepository : IAppointmentRepository
{
    private const string BookingLockSql = """
        DECLARE @lockResult int;
        EXEC @lockResult = sp_getapplock
            @Resource = N'FisioMarca.BookingAgenda',
            @LockMode = N'Exclusive',
            @LockOwner = N'Transaction',
            @LockTimeout = 15000;
        IF @lockResult < 0
            THROW 51000, N'No se pudo bloquear la agenda para reservar.', 1;
        """;

    private readonly FisioMarcaDbContext _dbContext;

    public AppointmentRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<Service>> GetActiveServicesAsync(
        IReadOnlyCollection<int> serviceIds,
        CancellationToken cancellationToken)
    {
        if (serviceIds.Count == 0)
        {
            return [];
        }

        return await _dbContext.Services
            .AsNoTracking()
            .Include(service => service.Category)
            .Where(service =>
                serviceIds.Contains(service.Id) &&
                service.IsActive &&
                (service.Category == null || service.Category.IsActive))
            .ToListAsync(cancellationToken);
    }

    public async Task<Holiday?> GetHolidayAsync(DateOnly date, CancellationToken cancellationToken)
    {
        return await _dbContext.Holidays
            .AsNoTracking()
            .FirstOrDefaultAsync(holiday => holiday.Date == date, cancellationToken);
    }

    public async Task<IReadOnlyList<Appointment>> GetOccupiedForRangeAsync(
        DateTime startUtc,
        DateTime endUtc,
        DateTime nowUtc,
        int? excludeAppointmentId,
        CancellationToken cancellationToken)
    {
        // Una cita ocupa la franja si está confirmada (Programada/Atendida) o si es una
        // retención PendientePago cuya orden sigue Pendiente y aún no vence.
        var query = _dbContext.Appointments
            .AsNoTracking()
            .Where(appointment =>
                (appointment.Status == AppointmentStatus.Programada ||
                 appointment.Status == AppointmentStatus.Atendida ||
                 (appointment.Status == AppointmentStatus.PendientePago &&
                  appointment.PaymentOrder != null &&
                  appointment.PaymentOrder.Status == PaymentStatus.Pendiente &&
                  appointment.PaymentOrder.ExpiresAtUtc > nowUtc)) &&
                appointment.StartUtc < endUtc &&
                appointment.EndUtc > startUtc);

        if (excludeAppointmentId is not null)
        {
            query = query.Where(appointment => appointment.Id != excludeAppointmentId);
        }

        return await query.ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Appointment>> GetByUserAsync(string userId, CancellationToken cancellationToken)
    {
        return await _dbContext.Appointments
            .AsNoTracking()
            .Include(appointment => appointment.PaymentOrder)
            .Where(appointment => appointment.UserId == userId)
            .OrderByDescending(appointment => appointment.StartUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<Appointment?> GetByIdAsync(int appointmentId, CancellationToken cancellationToken)
    {
        return await _dbContext.Appointments
            .Include(appointment => appointment.PaymentOrder)
                .ThenInclude(order => order!.Appointments)
            .Include(appointment => appointment.PaymentOrder)
                .ThenInclude(order => order!.Refunds)
            .FirstOrDefaultAsync(appointment => appointment.Id == appointmentId, cancellationToken);
    }

    public void AddRange(IEnumerable<Appointment> appointments)
    {
        _dbContext.Appointments.AddRange(appointments);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<T> WithExclusiveBookingLockAsync<T>(
        Func<CancellationToken, Task<T>> action,
        CancellationToken cancellationToken)
    {
        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);
        await _dbContext.Database.ExecuteSqlRawAsync(BookingLockSql, cancellationToken);

        try
        {
            var result = await action(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }
}
