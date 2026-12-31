using System.Net;
using System.Security.Cryptography;
using System.Text;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Accounts;

/// <summary>
/// Casos de uso de cuentas y sesiones: registro, login, renovación, logout, perfil,
/// cambio de contraseña y recuperación por email.
/// </summary>
public sealed class AccountService
{
    public const string ForgotPasswordMessage =
        "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.";

    public const string InvalidResetLinkMessage =
        "El enlace para restablecer la contraseña no es válido o ha vencido. Solicita uno nuevo.";

    private readonly IAccountStore _accountStore;
    private readonly IRefreshTokenRepository _refreshTokens;
    private readonly IAccessTokenService _accessTokenService;
    private readonly IEmailSender _emailSender;
    private readonly TimeProvider _timeProvider;
    private readonly AuthOptions _authOptions;
    private readonly AppOptions _appOptions;

    public AccountService(
        IAccountStore accountStore,
        IRefreshTokenRepository refreshTokens,
        IAccessTokenService accessTokenService,
        IEmailSender emailSender,
        TimeProvider timeProvider,
        AuthOptions authOptions,
        AppOptions appOptions)
    {
        _accountStore = accountStore;
        _refreshTokens = refreshTokens;
        _accessTokenService = accessTokenService;
        _emailSender = emailSender;
        _timeProvider = timeProvider;
        _authOptions = authOptions;
        _appOptions = appOptions;
    }

    public async Task<AccountResult<AuthSession>> RegisterAsync(
        RegisterCommand command,
        CancellationToken cancellationToken = default)
    {
        var fullName = AccountRules.NormalizeFullName(command.FullName);
        var email = AccountRules.NormalizeEmail(command.Email);
        var phone = AccountRules.NormalizePhone(command.Phone);

        if (!AccountRules.IsValidFullName(fullName))
        {
            return AccountResult<AuthSession>.Fail(
                AccountError.Validation,
                "Ingresa tu nombre completo (máximo 150 caracteres).");
        }

        if (!AccountRules.IsValidEmail(email))
        {
            return AccountResult<AuthSession>.Fail(AccountError.Validation, "Ingresa un correo electrónico válido.");
        }

        if (!AccountRules.IsValidPhone(phone))
        {
            return AccountResult<AuthSession>.Fail(
                AccountError.Validation,
                "El teléfono solo puede contener números, espacios, +, -, paréntesis (entre 6 y 15 dígitos).");
        }

        if (!AccountRules.IsValidPassword(command.Password))
        {
            return AccountResult<AuthSession>.Fail(AccountError.Validation, PasswordValidationMessage(command.Password));
        }

        if (!string.Equals(command.Password, command.ConfirmPassword, StringComparison.Ordinal))
        {
            return AccountResult<AuthSession>.Fail(AccountError.Validation, "Las contraseñas no coinciden.");
        }

        var created = await _accountStore.CreateAsync(fullName, email, phone, command.Password, cancellationToken);
        if (!created.Succeeded || created.User is null)
        {
            return AccountResult<AuthSession>.Fail(
                created.ErrorType == AccountError.None ? AccountError.Validation : created.ErrorType,
                created.Error ?? "No se pudo crear la cuenta.");
        }

        return AccountResult<AuthSession>.Ok(await IssueSessionAsync(created.User, cancellationToken));
    }

    public async Task<AccountResult<AuthSession>> LoginAsync(
        LoginCommand command,
        CancellationToken cancellationToken = default)
    {
        var email = AccountRules.NormalizeEmail(command.Email);

        if (!AccountRules.IsValidEmail(email) || string.IsNullOrEmpty(command.Password))
        {
            return AccountResult<AuthSession>.Fail(AccountError.Validation, "Ingresa tu correo y contraseña.");
        }

        var user = await _accountStore.CheckCredentialsAsync(email, command.Password, cancellationToken);
        if (user is null)
        {
            return AccountResult<AuthSession>.Fail(AccountError.Unauthorized, "Correo o contraseña incorrectos.");
        }

        return AccountResult<AuthSession>.Ok(await IssueSessionAsync(user, cancellationToken));
    }

    public async Task<AccountResult<AuthSession>> RefreshAsync(
        string? refreshToken,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return AccountResult<AuthSession>.Fail(AccountError.Unauthorized, "La sesión no es válida.");
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var tokenHash = HashRefreshToken(refreshToken);
        var stored = await _refreshTokens.FindByHashAsync(tokenHash, cancellationToken);

        if (stored is null || !stored.IsActive(now))
        {
            if (stored is not null)
            {
                await RevokeStolenSessionsAsync(stored, now, cancellationToken);
            }

            return AccountResult<AuthSession>.Fail(
                AccountError.Unauthorized,
                "La sesión ha vencido. Inicia sesión nuevamente.");
        }

        var user = await _accountStore.FindByIdAsync(stored.UserId, cancellationToken);
        if (user is null)
        {
            stored.Revoke(now);
            await _refreshTokens.SaveChangesAsync(cancellationToken);

            return AccountResult<AuthSession>.Fail(AccountError.Unauthorized, "La sesión no es válida.");
        }

        var (newPlainToken, newStoredToken) = CreateRefreshToken(stored.UserId, now);
        stored.Revoke(now, newStoredToken.TokenHash);
        await _refreshTokens.AddAsync(newStoredToken, cancellationToken);
        await _refreshTokens.SaveChangesAsync(cancellationToken);

        return AccountResult<AuthSession>.Ok(CreateSession(user, newPlainToken, newStoredToken.ExpiresAtUtc));
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return;
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var stored = await _refreshTokens.FindByHashAsync(HashRefreshToken(refreshToken), cancellationToken);

        if (stored is not null && stored.IsActive(now))
        {
            stored.Revoke(now);
            await _refreshTokens.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task<AccountResult> ForgotPasswordAsync(
        ForgotPasswordCommand command,
        CancellationToken cancellationToken = default)
    {
        var email = AccountRules.NormalizeEmail(command.Email);
        if (!AccountRules.IsValidEmail(email))
        {
            return AccountResult.Fail(AccountError.Validation, "Ingresa un correo electrónico válido.");
        }

        var token = await _accountStore.CreatePasswordResetTokenAsync(email, cancellationToken);
        if (token is null)
        {
            // Misma respuesta exista o no la cuenta: no se revela qué correos están registrados.
            return AccountResult.Ok();
        }

        var user = await _accountStore.FindByEmailAsync(email, cancellationToken);
        var resetLink = BuildResetLink(email, token);
        var message = BuildPasswordResetEmail(email, user?.FullName ?? "Hola", resetLink);
        await _emailSender.SendAsync(message, cancellationToken);

        return AccountResult.Ok();
    }

    public async Task<AccountResult> ResetPasswordAsync(
        ResetPasswordCommand command,
        CancellationToken cancellationToken = default)
    {
        var email = AccountRules.NormalizeEmail(command.Email);

        if (!AccountRules.IsValidPassword(command.NewPassword))
        {
            return AccountResult.Fail(AccountError.Validation, PasswordValidationMessage(command.NewPassword));
        }

        if (!string.Equals(command.NewPassword, command.ConfirmPassword, StringComparison.Ordinal))
        {
            return AccountResult.Fail(AccountError.Validation, "Las contraseñas no coinciden.");
        }

        if (!AccountRules.IsValidEmail(email) || string.IsNullOrWhiteSpace(command.Token))
        {
            return AccountResult.Fail(AccountError.Validation, InvalidResetLinkMessage);
        }

        var user = await _accountStore.FindByEmailAsync(email, cancellationToken);
        if (user is null || !await _accountStore.ResetPasswordAsync(email, command.Token, command.NewPassword, cancellationToken))
        {
            return AccountResult.Fail(AccountError.Validation, InvalidResetLinkMessage);
        }

        await _refreshTokens.RevokeAllActiveAsync(
            user.Id,
            _timeProvider.GetUtcNow().UtcDateTime,
            cancellationToken);

        return AccountResult.Ok();
    }

    public async Task<AccountResult<UserProfileDto>> GetProfileAsync(
        string userId,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return AccountResult<UserProfileDto>.Fail(AccountError.NotFound, "Usuario no encontrado.");
        }

        var user = await _accountStore.FindByIdAsync(userId, cancellationToken);
        return user is null
            ? AccountResult<UserProfileDto>.Fail(AccountError.NotFound, "Usuario no encontrado.")
            : AccountResult<UserProfileDto>.Ok(user.ToDto());
    }

    public async Task<AccountResult<UserProfileDto>> UpdateProfileAsync(
        string userId,
        UpdateProfileCommand command,
        CancellationToken cancellationToken = default)
    {
        var fullName = AccountRules.NormalizeFullName(command.FullName);
        var phone = AccountRules.NormalizePhone(command.Phone);

        if (!AccountRules.IsValidFullName(fullName))
        {
            return AccountResult<UserProfileDto>.Fail(
                AccountError.Validation,
                "Ingresa tu nombre completo (máximo 150 caracteres).");
        }

        if (!AccountRules.IsValidPhone(phone))
        {
            return AccountResult<UserProfileDto>.Fail(
                AccountError.Validation,
                "El teléfono solo puede contener números, espacios, +, -, paréntesis (entre 6 y 15 dígitos).");
        }

        var updated = await _accountStore.UpdateProfileAsync(userId, fullName, phone, cancellationToken);
        if (!updated.Succeeded || updated.User is null)
        {
            return AccountResult<UserProfileDto>.Fail(
                updated.ErrorType == AccountError.None ? AccountError.Validation : updated.ErrorType,
                updated.Error ?? "No se pudo actualizar el perfil.");
        }

        return AccountResult<UserProfileDto>.Ok(updated.User.ToDto());
    }

    public async Task<AccountResult> ChangePasswordAsync(
        string userId,
        ChangePasswordCommand command,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(command.CurrentPassword))
        {
            return AccountResult.Fail(AccountError.Validation, "Ingresa tu contraseña actual.");
        }

        if (!AccountRules.IsValidPassword(command.NewPassword))
        {
            return AccountResult.Fail(AccountError.Validation, PasswordValidationMessage(command.NewPassword));
        }

        if (!string.Equals(command.NewPassword, command.ConfirmPassword, StringComparison.Ordinal))
        {
            return AccountResult.Fail(AccountError.Validation, "Las contraseñas no coinciden.");
        }

        var changed = await _accountStore.ChangePasswordAsync(
            userId,
            command.CurrentPassword,
            command.NewPassword,
            cancellationToken);

        if (!changed.Succeeded)
        {
            return AccountResult.Fail(
                changed.ErrorType == AccountError.None ? AccountError.Validation : changed.ErrorType,
                changed.Error ?? "No se pudo cambiar la contraseña.");
        }

        // Cambiar la contraseña cierra las demás sesiones del usuario.
        await _refreshTokens.RevokeAllActiveAsync(
            userId,
            _timeProvider.GetUtcNow().UtcDateTime,
            cancellationToken);

        return AccountResult.Ok();
    }

    /// <summary>
    /// Un refresh token revocado hace tiempo que vuelve a usarse indica que alguien más tiene una
    /// copia (p. ej. se lo robaron al dueño y este ya renovó la sesión): se cierran todas las
    /// sesiones activas del usuario. Las renovaciones casi simultáneas no se penalizan
    /// (margen `RefreshReuseGracePeriod`).
    /// </summary>
    private async Task RevokeStolenSessionsAsync(RefreshToken stored, DateTime utcNow, CancellationToken cancellationToken)
    {
        if (stored.RevokedAtUtc is { } revokedAt && utcNow - revokedAt > _authOptions.RefreshReuseGracePeriod)
        {
            await _refreshTokens.RevokeAllActiveAsync(stored.UserId, utcNow, cancellationToken);
        }
    }

    private static string PasswordValidationMessage(string? password)
    {
        return password is { Length: > AccountRules.PasswordMaxLength }
            ? AccountRules.PasswordTooLongMessage
            : AccountRules.PasswordRequirementMessage;
    }

    private async Task<AuthSession> IssueSessionAsync(AccountUser user, CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var (plainToken, storedToken) = CreateRefreshToken(user.Id, now);
        await _refreshTokens.AddAsync(storedToken, cancellationToken);
        await _refreshTokens.SaveChangesAsync(cancellationToken);

        return CreateSession(user, plainToken, storedToken.ExpiresAtUtc);
    }

    private AuthSession CreateSession(AccountUser user, string refreshToken, DateTime refreshExpiresAtUtc)
    {
        var accessToken = _accessTokenService.Create(user);

        return new AuthSession(
            accessToken.Token,
            accessToken.ExpiresAtUtc,
            refreshToken,
            refreshExpiresAtUtc,
            user);
    }

    private (string PlainToken, RefreshToken StoredToken) CreateRefreshToken(string userId, DateTime utcNow)
    {
        var plainToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');

        var storedToken = new RefreshToken
        {
            UserId = userId,
            TokenHash = HashRefreshToken(plainToken),
            CreatedAtUtc = utcNow,
            ExpiresAtUtc = utcNow.AddDays(_authOptions.RefreshTokenDays)
        };

        return (plainToken, storedToken);
    }

    private static string HashRefreshToken(string token)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
    }

    private string BuildResetLink(string email, string token)
    {
        var baseUrl = _appOptions.FrontendUrl.TrimEnd('/');
        return $"{baseUrl}/restablecer-password?email={Uri.EscapeDataString(email)}&token={Uri.EscapeDataString(token)}";
    }

    private static EmailMessage BuildPasswordResetEmail(string email, string fullName, string resetLink)
    {
        var safeName = WebUtility.HtmlEncode(fullName);
        var safeLink = WebUtility.HtmlEncode(resetLink);

        const string subject = "Restablece tu contraseña — FisioMarca";
        var textBody =
            $"Hola {fullName}:\n\n" +
            "Recibimos una solicitud para restablecer la contraseña de tu cuenta en FisioMarca.\n" +
            $"Abre este enlace para crear una contraseña nueva (válido por 2 horas):\n{resetLink}\n\n" +
            "Si no solicitaste este cambio, puedes ignorar este correo.\n";

        var htmlBody =
            "<p>Hola " + safeName + ":</p>" +
            "<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en FisioMarca.</p>" +
            $"<p><a href=\"{safeLink}\">Crear una contraseña nueva</a> (válido por 2 horas).</p>" +
            "<p>Si no solicitaste este cambio, puedes ignorar este correo.</p>";

        return new EmailMessage(email, fullName, subject, htmlBody, textBody);
    }
}
