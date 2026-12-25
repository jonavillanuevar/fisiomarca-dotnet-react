using FisioMarca.Application.Catalog;
using FisioMarca.Application.DTOs;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Categorías del catálogo público.</summary>
[ApiController]
[Route("api/categories")]
public sealed class CategoriesController : ControllerBase
{
    private readonly CatalogService _catalogService;

    public CategoriesController(CatalogService catalogService)
    {
        _catalogService = catalogService;
    }

    /// <summary>Lista las categorías activas, ordenadas por nombre.</summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<CategoryItem>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CategoryItem>>> Get(CancellationToken cancellationToken)
    {
        var categories = await _catalogService.GetCategoriesAsync(cancellationToken);

        return Ok(categories);
    }
}
