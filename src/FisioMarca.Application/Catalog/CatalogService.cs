using FisioMarca.Application.DTOs;

namespace FisioMarca.Application.Catalog;

/// <summary>
/// Casos de uso del catálogo público: listar servicios activos con filtros y listar categorías.
/// </summary>
public sealed class CatalogService
{
    private readonly IServiceRepository _repository;

    public CatalogService(IServiceRepository repository)
    {
        _repository = repository;
    }

    public async Task<IReadOnlyList<ServiceCatalogItem>> GetServicesAsync(
        ServiceCatalogFilter? filter,
        CancellationToken cancellationToken = default)
    {
        var normalizedFilter = Normalize(filter);
        var services = await _repository.GetActiveAsync(normalizedFilter, cancellationToken);

        return services.Select(service => service.ToDto()).ToList();
    }

    public async Task<IReadOnlyList<CategoryItem>> GetCategoriesAsync(
        CancellationToken cancellationToken = default)
    {
        var categories = await _repository.GetActiveCategoriesAsync(cancellationToken);

        return categories.Select(category => category.ToDto()).ToList();
    }

    /// <summary>
    /// Limpia los filtros que llegan del cliente: quita espacios del texto e ignora
    /// valores vacíos o fuera de rango (categoría 0, precio 0 o negativo).
    /// </summary>
    private static ServiceCatalogFilter Normalize(ServiceCatalogFilter? filter)
    {
        if (filter is null)
        {
            return new ServiceCatalogFilter();
        }

        var search = string.IsNullOrWhiteSpace(filter.Search) ? null : filter.Search.Trim();
        var categoryId = filter.CategoryId is > 0 ? filter.CategoryId : null;
        var maxPrice = filter.MaxPrice is > 0 ? filter.MaxPrice : null;

        return new ServiceCatalogFilter(search, categoryId, maxPrice);
    }
}
