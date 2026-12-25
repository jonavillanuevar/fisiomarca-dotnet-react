using System.Security.Claims;
using FisioMarca.Api.Contracts;
using FisioMarca.Api.Security;
using FisioMarca.Application.Accounts;
using FisioMarca.Application.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Controllers;

/// <summary>Perfil del usuario autenticado. Siempre opera sobre el usuario del JWT, nunca sobre un id ajeno.</summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public sealed class ProfileController : ControllerBase
{
    private readonly AccountService _accountService;

    public ProfileController(AccountService accountService)
    {
        _accountService = accountService;
    }

    [HttpGet]
    [ProducesResponseType<UserProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var result = await _accountService.GetProfileAsync(CurrentUserId, cancellationToken);
        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpPut]
    [ProducesResponseType<UserProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Update(UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        var result = await _accountService.UpdateProfileAsync(
            CurrentUserId,
            new UpdateProfileCommand(request.FullName ?? string.Empty, request.Phone),
            cancellationToken);

        return result.Succeeded && result.Value is not null
            ? Ok(result.Value)
            : ApiResults.Error(result.ErrorType, result.Error);
    }

    [HttpPost("change-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        var result = await _accountService.ChangePasswordAsync(
            CurrentUserId,
            new ChangePasswordCommand(
                request.CurrentPassword ?? string.Empty,
                request.NewPassword ?? string.Empty,
                request.ConfirmPassword ?? string.Empty),
            cancellationToken);

        if (!result.Succeeded)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        // Cambiar la contraseña cierra todas las sesiones; la SPA pedirá iniciar sesión de nuevo.
        AuthCookies.Clear(Request, Response);
        return NoContent();
    }

    private string CurrentUserId => User.FindFirstValue("sub") ?? string.Empty;
}
