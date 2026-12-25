using System.Security.Claims;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Punto de entrada del panel de administración; en la porción 4 se ampliará con sus recursos.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = AppRoles.Admin)]
public sealed class AdminController : ControllerBase
{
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
}
