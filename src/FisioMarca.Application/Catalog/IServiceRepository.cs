using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Catalog;

/// <summary>
/// Acceso a los servicios y categorías del catálogo.
/// La implementación real (EF Core + SQL Server) vive en Infrastructure.
/// </summary>
public interface IServiceRepository
{
    Task<IReadOnlyList<Service>> GetActiveAsync(ServiceCatalogFilter filter, CancellationToken cancellationToken);

    Task<IReadOnlyList<Category>> GetActiveCategoriesAsync(CancellationToken cancellationToken);
}
