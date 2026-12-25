namespace FisioMarca.Application.Accounts;

public enum AccountError
{
    None,
    Validation,
    Unauthorized,
    NotFound
}

public sealed record AccountResult(bool Succeeded, string? Error, AccountError ErrorType)
{
    public static AccountResult Ok() => new(true, null, AccountError.None);

    public static AccountResult Fail(AccountError errorType, string error) => new(false, error, errorType);
}

public sealed record AccountResult<T>(bool Succeeded, T? Value, string? Error, AccountError ErrorType)
{
    public static AccountResult<T> Ok(T value) => new(true, value, null, AccountError.None);

    public static AccountResult<T> Fail(AccountError errorType, string error) =>
        new(false, default, error, errorType);
}

/// <summary>Datos del usuario autenticado que viajan dentro de los casos de uso.</summary>
public sealed record AccountUser(string Id, string FullName, string Email, string? Phone, string Role);

/// <summary>Sesión recién emitida: incluye el refresh token en claro solo para colocarlo en la cookie.</summary>
public sealed record AuthSession(
    string AccessToken,
    DateTime AccessTokenExpiresAtUtc,
    string RefreshToken,
    DateTime RefreshTokenExpiresAtUtc,
    AccountUser User);

public sealed record AccessToken(string Token, DateTime ExpiresAtUtc);
