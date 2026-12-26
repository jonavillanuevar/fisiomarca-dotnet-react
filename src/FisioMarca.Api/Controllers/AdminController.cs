using System.Security.Claims;
using FisioMarca.Api.Contracts;
using FisioMarca.Api.Security;
using FisioMarca.Application.Admin;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Recursos del panel de administración. Solo rol Admin.</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = AppRoles.Admin)]
public sealed class AdminController : ControllerBase
{
    private const string PdfContentType = "application/pdf";
    private const string ExcelContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private readonly DashboardService _dashboardService;
    private readonly AdminCatalogService _catalogService;
    private readonly AdminAppointmentService _appointmentService;
    private readonly AdminClientService _clientService;
    private readonly IAdminReportExporter _reportExporter;

    public AdminController(
        DashboardService dashboardService,
        AdminCatalogService catalogService,
        AdminAppointmentService appointmentService,
        AdminClientService clientService,
        IAdminReportExporter reportExporter)
    {
        _dashboardService = dashboardService;
        _catalogService = catalogService;
        _appointmentService = appointmentService;
        _clientService = clientService;
        _reportExporter = reportExporter;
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

    // ---------- Servicios ----------

    [HttpGet("services")]
    [ProducesResponseType<IReadOnlyList<AdminServiceItem>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetServices(CancellationToken cancellationToken)
    {
        return Ok(await _catalogService.GetServicesAsync(cancellationToken));
    }

    [HttpGet("categories")]
    [ProducesResponseType<IReadOnlyList<AdminCategoryItem>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        return Ok(await _catalogService.GetCategoriesAsync(cancellationToken));
    }

    [HttpPost("services")]
    [ProducesResponseType<AdminServiceItem>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateService(SaveServiceRequest request, CancellationToken cancellationToken)
    {
        var result = await _catalogService.CreateAsync(ToCommand(request), cancellationToken);
        if (!result.Succeeded || result.Value is null)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        return Created($"/api/admin/services/{result.Value.Id}", result.Value);
    }

    [HttpPut("services/{id:int}")]
    [ProducesResponseType<AdminServiceItem>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateService(
        int id,
        SaveServiceRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _catalogService.UpdateAsync(id, ToCommand(request), cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    // ---------- Clientes ----------

    [HttpGet("clients")]
    [ProducesResponseType<AdminClientListDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetClients(
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        CancellationToken cancellationToken)
    {
        var result = await _clientService.SearchAsync(search, page, pageSize, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    // ---------- Reservas ----------

    [HttpGet("appointments")]
    [ProducesResponseType<AdminAppointmentListDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetAppointments(
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int? serviceId,
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        CancellationToken cancellationToken)
    {
        var result = await _appointmentService.SearchAsync(
            from,
            to,
            status,
            search,
            serviceId,
            page,
            pageSize,
            cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpGet("appointments/export")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportAppointments(
        [FromQuery] string? format,
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int? serviceId,
        CancellationToken cancellationToken)
    {
        var normalizedFormat = format?.Trim().ToLowerInvariant();
        if (normalizedFormat is not ("pdf" or "xlsx"))
        {
            return BadRequest(new { message = "El formato debe ser pdf o xlsx." });
        }

        var result = await _appointmentService.GetExportAsync(from, to, status, search, serviceId, cancellationToken);
        if (!result.Succeeded || result.Value is null)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        var data = result.Value;
        var isPdf = normalizedFormat == "pdf";
        var bytes = isPdf ? _reportExporter.BuildPdf(data) : _reportExporter.BuildExcel(data);
        var fileName = $"reservas-fisiomarca-{data.From}-a-{data.To}.{(isPdf ? "pdf" : "xlsx")}";

        return File(bytes, isPdf ? PdfContentType : ExcelContentType, fileName);
    }

    private static SaveServiceCommand ToCommand(SaveServiceRequest request) => new(
        request.Name,
        request.Description,
        request.Price,
        request.CategoryId,
        request.ImageUrl,
        request.IsActive);
}
