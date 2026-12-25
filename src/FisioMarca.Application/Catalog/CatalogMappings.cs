using FisioMarca.Application.DTOs;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Catalog;

/// <summary>
/// Mapeo manual de entidades del catálogo a DTOs de la API.
/// </summary>
public static class CatalogMappings
{
    public static ServiceCatalogItem ToDto(this Service service) => new(
        service.Id,
        service.Name,
        service.Description,
        service.Price,
        service.ImageUrl,
        service.CategoryId,
        service.Category?.Name);

    public static CategoryItem ToDto(this Category category) => new(
        category.Id,
        category.Name,
        category.Description,
        category.ImageUrl);
}
