namespace FisioMarca.Application.DTOs;

/// <summary>Datos públicos del usuario autenticado (nunca incluye contraseña ni tokens).</summary>
public sealed record UserProfileDto(
    string Id,
    string FullName,
    string Email,
    string? Phone,
    string Role);

/// <summary>Respuesta de registro, login o renovación. El refresh token viaja solo en la cookie HttpOnly.</summary>
public sealed record AuthResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    UserProfileDto User);
