using System.Globalization;
using FisioMarca.Api.Contracts;
using FisioMarca.Api.Security;
using FisioMarca.Application.Accounts;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace FisioMarca.Api.Controllers;

/// <summary>Registro, login, renovación de sesión, logout y recuperación de contraseña.</summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly AccountService _accountService;
    private readonly LoginAttemptLimiter _loginAttemptLimiter;

    public AuthController(AccountService accountService, LoginAttemptLimiter loginAttemptLimiter)
    {
        _accountService = accountService;
        _loginAttemptLimiter = loginAttemptLimiter;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(AccountRateLimitPolicies.Account)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Register(RegisterRequest request, CancellationToken cancellationToken)
    {
        var result = await _accountService.RegisterAsync(
            new RegisterCommand(
                request.FullName ?? string.Empty,
                request.Email ?? string.Empty,
                request.Phone,
                request.Password ?? string.Empty,
                request.ConfirmPassword ?? string.Empty),
            cancellationToken);

        if (!result.Succeeded || result.Value is null)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        return CreatedSession(result.Value);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(AccountRateLimitPolicies.Login)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var key = LoginAttemptLimiter.BuildKey(HttpContext, AccountRules.NormalizeEmail(request.Email));

        if (_loginAttemptLimiter.IsBlocked(key, out var retryAfter))
        {
            Response.Headers.RetryAfter = Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
            return StatusCode(
                StatusCodes.Status429TooManyRequests,
                new { message = "Demasiados intentos de inicio de sesión. Espera un momento e inténtalo de nuevo." });
        }

        var result = await _accountService.LoginAsync(
            new LoginCommand(request.Email ?? string.Empty, request.Password ?? string.Empty),
            cancellationToken);

        if (!result.Succeeded || result.Value is null)
        {
            if (result.ErrorType == AccountError.Unauthorized)
            {
                _loginAttemptLimiter.RecordFailure(key);
            }

            return ApiResults.Error(result.ErrorType, result.Error);
        }

        _loginAttemptLimiter.Reset(key);
        return OkSession(result.Value);
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Refresh(CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(AuthCookies.Name, out var refreshToken);
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            // Visitante sin sesión: 204 evita ruido de errores 401 en la consola del navegador.
            return NoContent();
        }

        var result = await _accountService.RefreshAsync(refreshToken, cancellationToken);

        if (!result.Succeeded || result.Value is null)
        {
            AuthCookies.Clear(Request, Response);
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        return OkSession(result.Value);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(AuthCookies.Name, out var refreshToken);
        await _accountService.LogoutAsync(refreshToken, cancellationToken);
        AuthCookies.Clear(Request, Response);

        return NoContent();
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(AccountRateLimitPolicies.Account)]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        var result = await _accountService.ForgotPasswordAsync(
            new ForgotPasswordCommand(request.Email ?? string.Empty),
            cancellationToken);

        if (!result.Succeeded)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        return Accepted(new { message = AccountService.ForgotPasswordMessage });
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(AccountRateLimitPolicies.Account)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var result = await _accountService.ResetPasswordAsync(
            new ResetPasswordCommand(
                request.Email ?? string.Empty,
                request.Token ?? string.Empty,
                request.NewPassword ?? string.Empty,
                request.ConfirmPassword ?? string.Empty),
            cancellationToken);

        if (!result.Succeeded)
        {
            return ApiResults.Error(result.ErrorType, result.Error);
        }

        // Las sesiones anteriores quedan revocadas; también se limpia la cookie de este navegador.
        AuthCookies.Clear(Request, Response);
        return NoContent();
    }

    private IActionResult CreatedSession(AuthSession session)
    {
        AuthCookies.Set(Request, Response, session.RefreshToken, session.RefreshTokenExpiresAtUtc);
        return StatusCode(StatusCodes.Status201Created, session.ToResponse());
    }

    private IActionResult OkSession(AuthSession session)
    {
        AuthCookies.Set(Request, Response, session.RefreshToken, session.RefreshTokenExpiresAtUtc);
        return Ok(session.ToResponse());
    }
}
