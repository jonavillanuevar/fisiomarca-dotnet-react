using System.Globalization;
using System.Security.Claims;
using FisioMarca.Api.Contracts;
using FisioMarca.Api.Security;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>
/// Agenda y reservas del cliente autenticado.
/// La disponibilidad es pública; el resto de operaciones exige sesión y respeta la propiedad
/// de cada cita (un cliente solo ve/modifica las suyas; el admin puede cancelar/reprogramar).
/// </summary>
[ApiController]
[Route("api/appointments")]
[Authorize]
public sealed class AppointmentsController : ControllerBase
{
    private readonly AppointmentService _appointmentService;

    public AppointmentsController(AppointmentService appointmentService)
    {
        _appointmentService = appointmentService;
    }

    [HttpGet("availability")]
    [AllowAnonymous]
    [ProducesResponseType<AvailabilityDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetAvailability(
        [FromQuery] string? date,
        [FromQuery] string? serviceIds,
        [FromQuery] int? excludeAppointmentId,
        CancellationToken cancellationToken)
    {
        if (!DateOnly.TryParseExact(
                date?.Trim(),
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var parsedDate))
        {
            return BadRequest(new { message = "La fecha no es válida." });
        }

        var result = await _appointmentService.GetAvailabilityAsync(
            parsedDate,
            ParseServiceIds(serviceIds),
            excludeAppointmentId,
            cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpGet]
    [ProducesResponseType<IReadOnlyList<AppointmentDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMine(CancellationToken cancellationToken)
    {
        var result = await _appointmentService.GetMineAsync(CurrentUserId, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpPost]
    [ProducesResponseType<BookingResultDto>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(CreateAppointmentRequest request, CancellationToken cancellationToken)
    {
        var command = new CreateAppointmentCommand(
            request.ServiceIds ?? [],
            request.Date ?? string.Empty,
            request.StartTime ?? string.Empty,
            request.Notes,
            User.FindFirstValue("email"));

        var result = await _appointmentService.CreateAsync(CurrentUserId, command, cancellationToken);

        if (!result.Succeeded || result.Value is null)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        var firstId = result.Value.Appointments[0].Id;
        return Created($"/api/appointments/{firstId}", result.Value);
    }

    [HttpPost("{id:int}/cancel")]
    [ProducesResponseType<AppointmentDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cancel(int id, CancellationToken cancellationToken)
    {
        var result = await _appointmentService.CancelAsync(CurrentUserId, IsAdmin, id, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpPut("{id:int}/reschedule")]
    [ProducesResponseType<AppointmentDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reschedule(
        int id,
        RescheduleAppointmentRequest request,
        CancellationToken cancellationToken)
    {
        var command = new RescheduleAppointmentCommand(
            request.Date ?? string.Empty,
            request.StartTime ?? string.Empty,
            request.ServiceId);

        var result = await _appointmentService.RescheduleAsync(CurrentUserId, IsAdmin, id, command, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpPost("{id:int}/attend")]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType<AppointmentDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MarkAttended(int id, CancellationToken cancellationToken)
    {
        var result = await _appointmentService.MarkAttendedAsync(id, cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    private bool IsAdmin => User.IsInRole(AppRoles.Admin);

    private string CurrentUserId => User.FindFirstValue("sub") ?? string.Empty;

    private static List<int> ParseServiceIds(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return [];
        }

        return raw
            .Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(part => int.TryParse(part, NumberStyles.Integer, CultureInfo.InvariantCulture, out var id) ? id : 0)
            .Where(id => id > 0)
            .ToList();
    }
}
