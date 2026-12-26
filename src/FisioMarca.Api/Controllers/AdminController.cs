using System.Security.Claims;
using FisioMarca.Api.Security;
using FisioMarca.Application.Admin;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Recursos del panel de administración (porción 4). Solo rol Admin.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = AppRoles.Admin)]
public sealed class AdminController : ControllerBase
{
    private readonly DashboardService _dashboardService;

    public AdminController(DashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("health")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public IActionResult GetHealth()
    {
        return Ok(new
        {
            status = "ok",
            scope = "admin",
            email = User.FindFirstValue("email")
        });
    }

    /// <summary>
    /// Indicadores del dashboard para el rango [from, to] en hora de Lima (yyyy-MM-dd)
    /// y el calendario del mes indicado (yyyy-MM, por defecto el mes de "from").
    /// </summary>
    [HttpGet("dashboard")]
    [ProducesResponseType<DashboardDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboard(
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? month,
        CancellationToken cancellationToken)
    {
        var result = await _dashboardService.GetDashboardAsync(from, to, month, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }
}
