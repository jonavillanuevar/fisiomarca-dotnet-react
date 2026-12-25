namespace FisioMarca.Application.Accounts;

/// <summary>Duración de la sesión: JWT corto y refresh token de varios días.</summary>
public sealed class AuthOptions
{
    public int AccessTokenMinutes { get; init; } = 15;

    public int RefreshTokenDays { get; init; } = 7;
}

/// <summary>URL pública del frontend, usada para armar los enlaces de recuperación.</summary>
public sealed class AppOptions
{
    public string FrontendUrl { get; init; } = "http://localhost:5173";
}
