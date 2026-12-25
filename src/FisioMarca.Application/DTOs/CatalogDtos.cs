namespace FisioMarca.Application.DTOs;

/// <summary>Servicio tal como lo expone la API en el catálogo público.</summary>
public sealed record ServiceCatalogItem(
    int Id,
    string Name,
    string? Description,
    decimal Price,
    string? ImageUrl,
    int? CategoryId,
    string? CategoryName);

/// <summary>Categoría del catálogo público.</summary>
public sealed record CategoryItem(
    int Id,
    string Name,
    string? Description,
    string? ImageUrl);
