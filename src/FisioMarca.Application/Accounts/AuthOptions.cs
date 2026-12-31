namespace FisioMarca.Application.Accounts;

/// <summary>Duración de la sesión: JWT corto y refresh token de varios días.</summary>
public sealed class AuthOptions
{
    public int AccessTokenMinutes { get; init; } = 15;

    public int RefreshTokenDays { get; init; } = 7;

    /// <summary>
    /// Margen en el que se tolera reutilizar un refresh token recién rotado (dos pestañas que
    /// renuevan la sesión a la vez). Pasado ese plazo, reutilizarlo se trata como robo de sesión.
    /// </summary>
    public TimeSpan RefreshReuseGracePeriod { get; init; } = TimeSpan.FromSeconds(30);
}

/// <summary>URL pública del frontend, usada para armar los enlaces de recuperación.</summary>
public sealed class AppOptions
{
    public string FrontendUrl { get; init; } = "http://localhost:5173";
}
