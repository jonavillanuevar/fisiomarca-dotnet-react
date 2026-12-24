using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>
/// Endpoint público y sencillo para comprobar que la API está viva.
/// </summary>
[ApiController]
[Route("api/health")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "ok",
            service = "FisioMarca.Api",
            timestampUtc = DateTime.UtcNow
        });
    }
}
