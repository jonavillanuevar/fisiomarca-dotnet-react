namespace FisioMarca.Application.Catalog;

/// <summary>
/// Filtros opcionales del catálogo público.
/// </summary>
/// <param name="Search">Texto a buscar en nombre, descripción o categoría.</param>
/// <param name="CategoryId">Identificador de la categoría.</param>
/// <param name="MaxPrice">Precio máximo en soles.</param>
public sealed record ServiceCatalogFilter(
    string? Search = null,
    int? CategoryId = null,
    decimal? MaxPrice = null);
