namespace FisioMarca.Application.Accounts;

public sealed record AccountStoreResult(
    bool Succeeded,
    AccountUser? User = null,
    string? Error = null,
    AccountError ErrorType = AccountError.None)
{
    public static AccountStoreResult Ok(AccountUser? user = null) => new(true, user);

    public static AccountStoreResult Fail(AccountError errorType, string error) => new(false, null, error, errorType);
}

/// <summary>
/// Puerto hacia el almacén de usuarios (ASP.NET Core Identity en Infrastructure).
/// Mantiene a Application libre de dependencias de Identity y ASP.NET Core.
/// </summary>
public interface IAccountStore
{
    Task<AccountStoreResult> CreateAsync(
        string fullName,
        string email,
        string? phone,
        string password,
        CancellationToken cancellationToken);

    Task<AccountUser?> CheckCredentialsAsync(string email, string password, CancellationToken cancellationToken);

    Task<AccountUser?> FindByIdAsync(string userId, CancellationToken cancellationToken);

    Task<AccountUser?> FindByEmailAsync(string email, CancellationToken cancellationToken);

    Task<AccountStoreResult> UpdateProfileAsync(
        string userId,
        string fullName,
        string? phone,
        CancellationToken cancellationToken);

    Task<AccountStoreResult> ChangePasswordAsync(
        string userId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken);

    Task<string?> CreatePasswordResetTokenAsync(string email, CancellationToken cancellationToken);

    Task<bool> ResetPasswordAsync(string email, string token, string newPassword, CancellationToken cancellationToken);
}
