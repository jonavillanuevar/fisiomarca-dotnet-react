using FisioMarca.Application.Admin;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Consultas EF Core de citas para el panel de administración (con paginación SQL).</summary>
public sealed class AdminAppointmentRepository : IAdminAppointmentRepository
{
    private readonly FisioMarcaDbContext _dbContext;

    public AdminAppointmentRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<int> CountAsync(
        AdminAppointmentCriteria criteria,
        CancellationToken cancellationToken)
    {
        return await BuildFilteredQuery(criteria).CountAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<AdminAppointmentRecord>> SearchAsync(
        AdminAppointmentCriteria criteria,
        int? skip,
        int? take,
        CancellationToken cancellationToken)
    {
        IQueryable<Appointment> query = BuildFilteredQuery(criteria)
            .OrderByDescending(appointment => appointment.StartUtc)
            .ThenByDescending(appointment => appointment.Id);

        if (skip is not null)
        {
            query = query.Skip(skip.Value);
        }

        if (take is not null)
        {
            query = query.Take(take.Value);
        }

        return await query
            .Join(
                _dbContext.Users.AsNoTracking(),
                appointment => appointment.UserId,
                user => user.Id,
                (appointment, user) => new { appointment, user })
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
                item.appointment.CreatedAtUtc,
                item.appointment.PaymentOrder != null ? item.appointment.PaymentOrder.Reference : null,
                item.appointment.PaymentOrder != null ? item.appointment.PaymentOrder.Status : (PaymentStatus?)null,
                item.appointment.PaymentOrder != null ? item.appointment.PaymentOrder.Amount : 0m,
                item.appointment.PaymentOrder != null ? item.appointment.PaymentOrder.RefundedAmount : 0m))
            .ToListAsync(cancellationToken);
    }

    private IQueryable<Appointment> BuildFilteredQuery(AdminAppointmentCriteria criteria)
    {
        var query = _dbContext.Appointments.AsNoTracking();

        if (criteria.StartUtc is not null)
        {
            var startUtc = criteria.StartUtc.Value;
            query = query.Where(appointment => appointment.StartUtc >= startUtc);
        }

        if (criteria.EndUtc is not null)
        {
            var endUtc = criteria.EndUtc.Value;
            query = query.Where(appointment => appointment.StartUtc < endUtc);
        }

        if (criteria.Status is not null)
        {
            var status = criteria.Status.Value;
            query = query.Where(appointment => appointment.Status == status);
        }

        if (criteria.ServiceId is not null)
        {
            var serviceId = criteria.ServiceId.Value;
            query = query.Where(appointment => appointment.ServiceId == serviceId);
        }

        if (criteria.Search is not null)
        {
            var search = criteria.Search;
            query = query.Where(appointment =>
                _dbContext.Users.Any(user =>
                    user.Id == appointment.UserId &&
                    (user.FullName.Contains(search) ||
                     (user.Email != null && user.Email.Contains(search)) ||
                     appointment.ServiceName.Contains(search))));
        }

        return query;
    }
}
