using FisioMarca.Application.Catalog;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>
/// Implementación con EF Core de las consultas del catálogo.
/// </summary>
public sealed class ServiceRepository : IServiceRepository
{
    private const string LikeEscapeCharacter = "\\";

    private readonly FisioMarcaDbContext _dbContext;

    public ServiceRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<Service>> GetActiveAsync(
        ServiceCatalogFilter filter,
        CancellationToken cancellationToken)
    {
        var query = _dbContext.Services
            .AsNoTracking()
            .Include(service => service.Category)
            // Un servicio se oculta si está inactivo o si su categoría está inactiva.
            .Where(service => service.IsActive &&
                              (service.Category == null || service.Category.IsActive));

        if (filter.CategoryId is not null)
        {
            query = query.Where(service => service.CategoryId == filter.CategoryId);
        }

        if (filter.MaxPrice is not null)
        {
            query = query.Where(service => service.Price <= filter.MaxPrice);
        }

        if (filter.Search is not null)
        {
            // Se escapan los comodines de LIKE para que el texto se busque de forma literal.
            var pattern = BuildLikePattern(filter.Search);

            query = query.Where(service =>
                EF.Functions.Like(service.Name, pattern, LikeEscapeCharacter) ||
                (service.Description != null &&
                 EF.Functions.Like(service.Description, pattern, LikeEscapeCharacter)) ||
                (service.Category != null &&
                 EF.Functions.Like(service.Category.Name, pattern, LikeEscapeCharacter)));
        }

        return await query
            .OrderBy(service => service.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Category>> GetActiveCategoriesAsync(CancellationToken cancellationToken)
    {
        return await _dbContext.Categories
            .AsNoTracking()
            .Where(category => category.IsActive)
            .OrderBy(category => category.Name)
            .ToListAsync(cancellationToken);
    }

    private static string BuildLikePattern(string search)
    {
        var escaped = search
            .Replace(LikeEscapeCharacter, LikeEscapeCharacter + LikeEscapeCharacter)
            .Replace("%", LikeEscapeCharacter + "%")
            .Replace("_", LikeEscapeCharacter + "_")
            .Replace("[", LikeEscapeCharacter + "[");

        return $"%{escaped}%";
    }
}
