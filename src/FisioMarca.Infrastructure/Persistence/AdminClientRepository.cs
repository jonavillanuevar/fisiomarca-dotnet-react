using FisioMarca.Application.Admin;
using FisioMarca.Domain;
using FisioMarca.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Clientes con rol Cliente y agregados de sus citas para el panel (paginado en SQL).</summary>
public sealed class AdminClientRepository : IAdminClientRepository
{
    private readonly FisioMarcaDbContext _dbContext;

    public AdminClientRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<int> CountAsync(string? search, CancellationToken cancellationToken)
    {
        var query = await BuildClientQueryAsync(search, cancellationToken);
        return query is null ? 0 : await query.CountAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<AdminClientRecord>> SearchAsync(
        string? search,
        DateTime nowUtc,
        int skip,
        int take,
        CancellationToken cancellationToken)
    {
        var query = await BuildClientQueryAsync(search, cancellationToken);
        if (query is null)
        {
            return [];
        }

        var users = await query
            .OrderBy(user => user.FullName)
            .ThenBy(user => user.Email)
            .Skip(skip)
            .Take(take)
            .ToListAsync(cancellationToken);
        if (users.Count == 0)
        {
            return [];
        }

        var userIds = users.Select(user => user.Id).ToList();
        var appointments = await _dbContext.Appointments
            .AsNoTracking()
            .Where(appointment => userIds.Contains(appointment.UserId))
            .Select(appointment => new
            {
                appointment.UserId,
                appointment.Status,
                appointment.ServicePrice,
                appointment.StartUtc
            })
            .ToListAsync(cancellationToken);

        var byUser = appointments.GroupBy(appointment => appointment.UserId)
            .ToDictionary(group => group.Key, group => group.ToList());

        return users.Select(user =>
        {
            byUser.TryGetValue(user.Id, out var items);
            items ??= [];
            var total = items.Count;
            var scheduled = items.Count(item => item.Status == AppointmentStatus.Programada);
            var attended = items.Count(item => item.Status == AppointmentStatus.Atendida);
            var cancelled = items.Count(item => item.Status == AppointmentStatus.Cancelada);
            var revenue = items
                .Where(item => item.Status == AppointmentStatus.Atendida)
                .Sum(item => item.ServicePrice);
            var next = items
                .Where(item => item.Status == AppointmentStatus.Programada && item.StartUtc >= nowUtc)
                .OrderBy(item => item.StartUtc)
                .Select(item => (DateTime?)item.StartUtc)
                .FirstOrDefault();
            var last = items
                .Where(item => item.StartUtc <= nowUtc)
                .OrderByDescending(item => item.StartUtc)
                .Select(item => (DateTime?)item.StartUtc)
                .FirstOrDefault();

            return new AdminClientRecord(
                user.Id,
                user.FullName,
                user.Email ?? string.Empty,
                user.PhoneNumber,
                total,
                scheduled,
                attended,
                cancelled,
                revenue,
                next,
                last);
        }).ToList();
    }

    private async Task<IQueryable<AppUser>?> BuildClientQueryAsync(
        string? search,
        CancellationToken cancellationToken)
    {
        var clientRoleId = await _dbContext.Roles
            .AsNoTracking()
            .Where(role => role.Name == AppRoles.Cliente)
            .Select(role => role.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (clientRoleId is null)
        {
            return null;
        }

        var query =
            from user in _dbContext.Users.AsNoTracking()
            join userRole in _dbContext.UserRoles.AsNoTracking() on user.Id equals userRole.UserId
            where userRole.RoleId == clientRoleId
            select user;

        if (search is not null)
        {
            query = query.Where(user =>
                user.FullName.Contains(search) ||
                (user.Email != null && user.Email.Contains(search)) ||
                (user.PhoneNumber != null && user.PhoneNumber.Contains(search)));
        }

        return query;
    }
}
