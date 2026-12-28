using FisioMarca.Application.Admin;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Consultas EF Core del dashboard de administración.</summary>
public sealed class DashboardRepository : IDashboardRepository
{
    private readonly FisioMarcaDbContext _dbContext;

    public DashboardRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<Appointment>> GetByRangeAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken)
    {
        return await _dbContext.Appointments
            .AsNoTracking()
            .Include(appointment => appointment.PaymentOrder)
            .Where(appointment =>
                appointment.Status != AppointmentStatus.PendientePago &&
                appointment.StartUtc >= startUtc &&
                appointment.StartUtc < endUtc)
            .OrderBy(appointment => appointment.StartUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<DashboardUpcomingRecord>> GetUpcomingAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken)
    {
        return await _dbContext.Appointments
            .AsNoTracking()
            .Where(appointment =>
                appointment.Status == AppointmentStatus.Programada &&
                appointment.StartUtc >= startUtc &&
                appointment.StartUtc < endUtc)
            .Join(
                _dbContext.Users.AsNoTracking(),
                appointment => appointment.UserId,
                user => user.Id,
                (appointment, user) => new { appointment, user })
            .OrderBy(item => item.appointment.StartUtc)
            .Select(item => new DashboardUpcomingRecord(
                item.appointment.Id,
                item.appointment.ServiceName,
                item.appointment.ServicePrice,
                item.appointment.StartUtc,
                item.appointment.EndUtc,
                item.appointment.Status,
                item.user.FullName,
                item.user.PhoneNumber))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<DashboardAgendaRecord>> GetAgendaAsync(
        DateTime startUtc,
        DateTime endUtc,
        CancellationToken cancellationToken)
    {
        return await _dbContext.Appointments
            .AsNoTracking()
            .Where(appointment =>
                appointment.Status != AppointmentStatus.PendientePago &&
                appointment.StartUtc >= startUtc &&
                appointment.StartUtc < endUtc)
            .Join(
                _dbContext.Users.AsNoTracking(),
                appointment => appointment.UserId,
                user => user.Id,
                (appointment, user) => new { appointment, user })
            .OrderBy(item => item.appointment.StartUtc)
            .Select(item => new DashboardAgendaRecord(
                item.appointment.Id,
                item.appointment.ServiceName,
                item.user.FullName,
                item.user.PhoneNumber,
                item.appointment.ServicePrice,
                item.appointment.StartUtc,
                item.appointment.EndUtc,
                item.appointment.Status,
                item.appointment.Notes))
            .ToListAsync(cancellationToken);
    }
}
