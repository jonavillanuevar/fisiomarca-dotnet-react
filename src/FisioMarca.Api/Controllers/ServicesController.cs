using FisioMarca.Application.Catalog;
using FisioMarca.Application.DTOs;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Catálogo público de servicios.</summary>
[ApiController]
[Route("api/services")]
public sealed class ServicesController : ControllerBase
{
    private readonly CatalogService _catalogService;

    public ServicesController(CatalogService catalogService)
    {
        _catalogService = catalogService;
    }

    /// <summary>
    /// Lista los servicios activos, ordenados por nombre.
    /// Permite filtrar por texto (search), categoría (categoryId) y precio máximo (maxPrice).
    /// </summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ServiceCatalogItem>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ServiceCatalogItem>>> Get(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] decimal? maxPrice,
        CancellationToken cancellationToken)
    {
        var filter = new ServiceCatalogFilter(search, categoryId, maxPrice);
        var services = await _catalogService.GetServicesAsync(filter, cancellationToken);

        return Ok(services);
    }
}
