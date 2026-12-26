using FisioMarca.Application.Admin;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Consultas EF Core de citas para el panel de administración.</summary>
public sealed class AdminAppointmentRepository : IAdminAppointmentRepository
{
    private readonly FisioMarcaDbContext _dbContext;

    public AdminAppointmentRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<AdminAppointmentRecord>> SearchAsync(
        AdminAppointmentCriteria criteria,
        CancellationToken cancellationToken)
    {
        var query = _dbContext.Appointments
            .AsNoTracking()
            .Join(
                _dbContext.Users.AsNoTracking(),
                appointment => appointment.UserId,
                user => user.Id,
                (appointment, user) => new { appointment, user });

        if (criteria.StartUtc is not null)
        {
            var startUtc = criteria.StartUtc.Value;
            query = query.Where(item => item.appointment.StartUtc >= startUtc);
        }

        if (criteria.EndUtc is not null)
        {
            var endUtc = criteria.EndUtc.Value;
            query = query.Where(item => item.appointment.StartUtc < endUtc);
        }

        if (criteria.Status is not null)
        {
            var status = criteria.Status.Value;
            query = query.Where(item => item.appointment.Status == status);
        }

        if (criteria.ServiceId is not null)
        {
            var serviceId = criteria.ServiceId.Value;
            query = query.Where(item => item.appointment.ServiceId == serviceId);
        }

        if (criteria.Search is not null)
        {
            var search = criteria.Search;
            query = query.Where(item =>
                item.user.FullName.Contains(search) ||
                (item.user.Email != null && item.user.Email.Contains(search)) ||
                item.appointment.ServiceName.Contains(search));
        }

        return await query
            .OrderByDescending(item => item.appointment.StartUtc)
            .ThenByDescending(item => item.appointment.Id)
            .Select(item => new AdminAppointmentRecord(
                item.appointment.Id,
                item.appointment.UserId,
                item.user.FullName,
                item.user.Email ?? string.Empty,
                item.user.PhoneNumber,
                item.appointment.ServiceId,
                item.appointment.ServiceName,
                item.appointment.ServicePrice,
                item.appointment.StartUtc,
                item.appointment.EndUtc,
                item.appointment.Status,
                item.appointment.Notes,
                item.appointment.CreatedAtUtc))
            .ToListAsync(cancellationToken);
    }
}
