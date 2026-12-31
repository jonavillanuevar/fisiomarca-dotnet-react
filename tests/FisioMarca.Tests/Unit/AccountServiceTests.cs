using System.Security.Cryptography;
using System.Text;
using FisioMarca.Application.Accounts;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Tests.Unit;

/// <summary>
/// Tests unitarios de AccountService con dobles en memoria para usuarios, refresh tokens,
/// JWT, correo y reloj. Aíslan las reglas del caso de uso sin ASP.NET Core ni base de datos.
/// </summary>
public class AccountServiceTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 25, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task RegisterAsync_ValidData_NormalizesFields_AndStoresHashedRefreshToken()
    {
        var context = CreateContext();

        var result = await context.Service.RegisterAsync(new RegisterCommand(
            "  Ana   Pérez  ",
            "  ANA@Example.com ",
            "  999 888 777 ",
            "Password1",
            "Password1"));

        Assert.True(result.Succeeded);
        var session = Assert.IsType<AuthSession>(result.Value);
        Assert.Equal("Ana Pérez", session.User.FullName);
        Assert.Equal("ana@example.com", session.User.Email);
        Assert.Equal("999 888 777", session.User.Phone);
        Assert.Equal(AppRoles.Cliente, session.User.Role);
        Assert.StartsWith("access-", session.AccessToken);
        Assert.Equal(Start.UtcDateTime.AddMinutes(15), session.AccessTokenExpiresAtUtc);
        Assert.Equal(Start.UtcDateTime.AddDays(7), session.RefreshTokenExpiresAtUtc);

        var stored = Assert.Single(context.Tokens.Tokens);
        Assert.Equal(Start.UtcDateTime, stored.CreatedAtUtc);
        Assert.Equal(Start.UtcDateTime.AddDays(7), stored.ExpiresAtUtc);
        Assert.Null(stored.RevokedAtUtc);
        Assert.NotEqual(session.RefreshToken, stored.TokenHash);
        Assert.Equal(Sha256Hex(session.RefreshToken), stored.TokenHash);
    }

    [Theory]
    [InlineData("Corta1", "Corta1")]
    [InlineData("sinmayuscula1", "sinmayuscula1")]
    [InlineData("SINMINUSCULA1", "SINMINUSCULA1")]
    [InlineData("SinDigitos", "SinDigitos")]
    [InlineData("Password1", "Password2")]
    public async Task RegisterAsync_InvalidPasswordOrMismatch_ReturnsValidation_WithoutCreatingAccount(
        string password,
        string confirmPassword)
    {
        var context = CreateContext();

        var result = await context.Service.RegisterAsync(new RegisterCommand(
            "Ana Pérez",
            "ana@example.com",
            null,
            password,
            confirmPassword));

        Assert.False(result.Succeeded);
        Assert.Equal(AccountError.Validation, result.ErrorType);
        Assert.Equal(0, context.Store.CreateCalls);
        Assert.Empty(context.Tokens.Tokens);
    }

    [Theory]
    [InlineData("no-es-correo", null)]
    [InlineData("ana@example.com", "12345")]
    [InlineData("ana@example.com", "999888777abc")]
    public async Task RegisterAsync_InvalidEmailOrPhone_ReturnsValidation(string email, string? phone)
    {
        var context = CreateContext();

        var result = await context.Service.RegisterAsync(new RegisterCommand(
            "Ana Pérez",
            email,
            phone,
            "Password1",
            "Password1"));

        Assert.False(result.Succeeded);
        Assert.Equal(AccountError.Validation, result.ErrorType);
        Assert.Equal(0, context.Store.CreateCalls);
    }

    [Fact]
    public async Task RegisterAsync_DuplicateEmail_ReturnsValidation()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("existing", "Ana", "ana@example.com", null, AppRoles.Cliente),
            "Password1");

        var result = await context.Service.RegisterAsync(new RegisterCommand(
            "Otra Ana",
            "ANA@EXAMPLE.COM",
            null,
            "Password1",
            "Password1"));

        Assert.False(result.Succeeded);
        Assert.Equal(AccountError.Validation, result.ErrorType);
        Assert.Contains("Ya existe una cuenta", result.Error);
        Assert.Empty(context.Tokens.Tokens);
    }

    [Fact]
    public async Task LoginAsync_ValidCredentials_IssuesSession_AndInvalidCredentialsFail()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Cliente Demo", "cliente@demo.com", "999888777", AppRoles.Cliente),
            "Cliente1234");

        var valid = await context.Service.LoginAsync(new LoginCommand("  CLIENTE@DEMO.COM ", "Cliente1234"));
        Assert.True(valid.Succeeded);
        Assert.Equal("Cliente Demo", valid.Value!.User.FullName);
        Assert.Single(context.Tokens.Tokens);

        var invalid = await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "ClaveIncorrecta1"));
        Assert.False(invalid.Succeeded);
        Assert.Equal(AccountError.Unauthorized, invalid.ErrorType);
        Assert.Single(context.Tokens.Tokens);
    }

    [Fact]
    public async Task RefreshAsync_ValidToken_RotatesAndRevokesOldToken_AndRejectsReuse()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Cliente Demo", "cliente@demo.com", null, AppRoles.Cliente),
            "Cliente1234");
        var login = await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "Cliente1234"));
        var first = login.Value!;

        context.Clock.Advance(TimeSpan.FromMinutes(2));
        var refresh = await context.Service.RefreshAsync(first.RefreshToken);

        Assert.True(refresh.Succeeded);
        var second = refresh.Value!;
        Assert.NotEqual(first.RefreshToken, second.RefreshToken);
        Assert.Equal(2, context.Tokens.Tokens.Count);

        var oldStored = context.Tokens.Tokens.Single(token => token.TokenHash == Sha256Hex(first.RefreshToken));
        Assert.Equal(Start.UtcDateTime.AddMinutes(2), oldStored.RevokedAtUtc);
        Assert.Equal(Sha256Hex(second.RefreshToken), oldStored.ReplacedByTokenHash);

        var reuse = await context.Service.RefreshAsync(first.RefreshToken);
        Assert.False(reuse.Succeeded);
        Assert.Equal(AccountError.Unauthorized, reuse.ErrorType);

        var secondRefresh = await context.Service.RefreshAsync(second.RefreshToken);
        Assert.True(secondRefresh.Succeeded);
        Assert.Equal(3, context.Tokens.Tokens.Count);
    }

    [Fact]
    public async Task RefreshAsync_ReusingARotatedTokenAfterTheGracePeriod_ClosesEverySession()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Cliente Demo", "cliente@demo.com", null, AppRoles.Cliente),
            "Cliente1234");
        var login = await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "Cliente1234"));
        var stolen = login.Value!.RefreshToken;

        // El dueño cierra sesión en su navegador y vuelve a entrar; el ladrón conserva la cookie vieja.
        await context.Service.LogoutAsync(stolen);
        context.Clock.Advance(TimeSpan.FromSeconds(31));
        var current = (await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "Cliente1234"))).Value!;

        // Reutilizar el token viejo más allá del margen se trata como robo: se cierra todo.
        var reuse = await context.Service.RefreshAsync(stolen);
        Assert.False(reuse.Succeeded);
        Assert.Equal(AccountError.Unauthorized, reuse.ErrorType);

        var afterReuse = await context.Service.RefreshAsync(current.RefreshToken);
        Assert.False(afterReuse.Succeeded);
        Assert.Equal(AccountError.Unauthorized, afterReuse.ErrorType);
        Assert.All(context.Tokens.Tokens, token => Assert.NotNull(token.RevokedAtUtc));
    }

    [Fact]
    public async Task RefreshAsync_ExpiredOrUnknownToken_ReturnsUnauthorized()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Cliente Demo", "cliente@demo.com", null, AppRoles.Cliente),
            "Cliente1234");
        var login = await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "Cliente1234"));

        context.Clock.Advance(TimeSpan.FromDays(7));
        var expired = await context.Service.RefreshAsync(login.Value!.RefreshToken);

        Assert.False(expired.Succeeded);
        Assert.Equal(AccountError.Unauthorized, expired.ErrorType);

        var unknown = await context.Service.RefreshAsync("token-que-no-existe");
        Assert.False(unknown.Succeeded);
        Assert.Equal(AccountError.Unauthorized, unknown.ErrorType);

        var missing = await context.Service.RefreshAsync(null);
        Assert.False(missing.Succeeded);
    }

    [Fact]
    public async Task LogoutAsync_RevokesRefreshToken_SoItCannotBeUsedAgain()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Cliente Demo", "cliente@demo.com", null, AppRoles.Cliente),
            "Cliente1234");
        var login = await context.Service.LoginAsync(new LoginCommand("cliente@demo.com", "Cliente1234"));

        await context.Service.LogoutAsync(login.Value!.RefreshToken);

        var stored = Assert.Single(context.Tokens.Tokens);
        Assert.NotNull(stored.RevokedAtUtc);
        Assert.False((await context.Service.RefreshAsync(login.Value.RefreshToken)).Succeeded);
    }

    [Fact]
    public async Task ForgotPasswordAsync_ExistingEmail_SendsResetLink_AndUnknownEmailSendsNothing()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Ana Pérez", "ana@example.com", null, AppRoles.Cliente),
            "Password1");
        context.Store.SetResetToken("ana@example.com", "tok+en/=especial");

        var existing = await context.Service.ForgotPasswordAsync(new ForgotPasswordCommand("ANA@example.com"));
        Assert.True(existing.Succeeded);

        var email = Assert.Single(context.Emails.Messages);
        Assert.Equal("ana@example.com", email.ToEmail);
        Assert.Equal("Ana Pérez", email.ToName);
        Assert.Contains(
            "https://app.fisiomarca.test/restablecer-password?email=ana%40example.com&token=tok%2Ben%2F%3Despecial",
            email.TextBody);
        Assert.Contains("2 horas", email.TextBody);

        var unknown = await context.Service.ForgotPasswordAsync(new ForgotPasswordCommand("nadie@example.com"));
        Assert.True(unknown.Succeeded);
        Assert.Single(context.Emails.Messages);

        var invalid = await context.Service.ForgotPasswordAsync(new ForgotPasswordCommand("no-es-correo"));
        Assert.False(invalid.Succeeded);
        Assert.Equal(AccountError.Validation, invalid.ErrorType);
        Assert.Single(context.Emails.Messages);
    }

    [Fact]
    public async Task ResetPasswordAsync_ValidToken_ChangesPassword_RevokesSessions_AndRejectsReuse()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Ana Pérez", "ana@example.com", null, AppRoles.Cliente),
            "Password1");
        var firstLogin = await context.Service.LoginAsync(new LoginCommand("ana@example.com", "Password1"));
        var secondLogin = await context.Service.LoginAsync(new LoginCommand("ana@example.com", "Password1"));
        context.Store.SetResetToken("ana@example.com", "reset-token-1");

        var reset = await context.Service.ResetPasswordAsync(new ResetPasswordCommand(
            "ana@example.com",
            "reset-token-1",
            "NewPassword1",
            "NewPassword1"));

        Assert.True(reset.Succeeded);
        Assert.Equal("NewPassword1", context.Store.PasswordOf("ana@example.com"));
        Assert.All(context.Tokens.Tokens, token => Assert.NotNull(token.RevokedAtUtc));
        Assert.False((await context.Service.RefreshAsync(firstLogin.Value!.RefreshToken)).Succeeded);
        Assert.False((await context.Service.RefreshAsync(secondLogin.Value!.RefreshToken)).Succeeded);

        var reuse = await context.Service.ResetPasswordAsync(new ResetPasswordCommand(
            "ana@example.com",
            "reset-token-1",
            "AnotherPassword1",
            "AnotherPassword1"));
        Assert.False(reuse.Succeeded);
        Assert.Equal(AccountError.Validation, reuse.ErrorType);

        var invalid = await context.Service.ResetPasswordAsync(new ResetPasswordCommand(
            "ana@example.com",
            "token-invalido",
            "AnotherPassword1",
            "AnotherPassword1"));
        Assert.False(invalid.Succeeded);

        var loginNew = await context.Service.LoginAsync(new LoginCommand("ana@example.com", "NewPassword1"));
        Assert.True(loginNew.Succeeded);
        var loginOld = await context.Service.LoginAsync(new LoginCommand("ana@example.com", "Password1"));
        Assert.False(loginOld.Succeeded);
    }

    [Fact]
    public async Task ChangePasswordAsync_RequiresCurrentPassword_AndRevokesSessionsOnSuccess()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Ana Pérez", "ana@example.com", null, AppRoles.Cliente),
            "Password1");
        var login = await context.Service.LoginAsync(new LoginCommand("ana@example.com", "Password1"));

        var wrongCurrent = await context.Service.ChangePasswordAsync(
            "u1",
            new ChangePasswordCommand("Incorrecta1", "NewPassword1", "NewPassword1"));

        Assert.False(wrongCurrent.Succeeded);
        Assert.Equal(AccountError.Validation, wrongCurrent.ErrorType);
        Assert.Null(Assert.Single(context.Tokens.Tokens).RevokedAtUtc);

        var changed = await context.Service.ChangePasswordAsync(
            "u1",
            new ChangePasswordCommand("Password1", "NewPassword1", "NewPassword1"));

        Assert.True(changed.Succeeded);
        Assert.Equal("NewPassword1", context.Store.PasswordOf("ana@example.com"));
        Assert.NotNull(Assert.Single(context.Tokens.Tokens).RevokedAtUtc);
        Assert.False((await context.Service.RefreshAsync(login.Value!.RefreshToken)).Succeeded);
    }

    [Fact]
    public async Task UpdateProfileAsync_NormalizesFields_AndValidatesPhoneAndExistence()
    {
        var context = CreateContext();
        context.Store.SeedUser(
            new AccountUser("u1", "Ana Pérez", "ana@example.com", null, AppRoles.Cliente),
            "Password1");

        var updated = await context.Service.UpdateProfileAsync(
            "u1",
            new UpdateProfileCommand("  Ana María   Pérez ", " +51 999 888 777 "));

        Assert.True(updated.Succeeded);
        Assert.Equal("Ana María Pérez", updated.Value!.FullName);
        Assert.Equal("+51 999 888 777", updated.Value.Phone);
        Assert.Equal("ana@example.com", updated.Value.Email);

        var invalidPhone = await context.Service.UpdateProfileAsync(
            "u1",
            new UpdateProfileCommand("Ana Pérez", "telefono-invalido"));
        Assert.False(invalidPhone.Succeeded);
        Assert.Equal(AccountError.Validation, invalidPhone.ErrorType);

        var missing = await context.Service.UpdateProfileAsync(
            "no-existe",
            new UpdateProfileCommand("Ana Pérez", null));
        Assert.False(missing.Succeeded);
        Assert.Equal(AccountError.NotFound, missing.ErrorType);

        var profile = await context.Service.GetProfileAsync("u1");
        Assert.True(profile.Succeeded);
        Assert.Equal("Ana María Pérez", profile.Value!.FullName);
    }

    private static ServiceContext CreateContext()
    {
        var clock = new FixedTimeProvider(Start);
        var authOptions = new AuthOptions();
        var appOptions = new AppOptions { FrontendUrl = "https://app.fisiomarca.test/" };
        var store = new FakeAccountStore();
        var tokens = new FakeRefreshTokenRepository();
        var emails = new FakeEmailSender();
        var accessTokens = new FakeAccessTokenService(clock, authOptions);
        var service = new AccountService(store, tokens, accessTokens, emails, clock, authOptions, appOptions);

        return new ServiceContext(service, store, tokens, emails, clock);
    }

    private static string Sha256Hex(string value)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();
    }

    private sealed record ServiceContext(
        AccountService Service,
        FakeAccountStore Store,
        FakeRefreshTokenRepository Tokens,
        FakeEmailSender Emails,
        FixedTimeProvider Clock);

    private sealed class FixedTimeProvider : TimeProvider
    {
        private DateTimeOffset _now;

        public FixedTimeProvider(DateTimeOffset now)
        {
            _now = now;
        }

        public override DateTimeOffset GetUtcNow() => _now;

        public void Advance(TimeSpan delta) => _now = _now.Add(delta);
    }

    private sealed class FakeAccessTokenService : IAccessTokenService
    {
        private readonly FixedTimeProvider _clock;
        private readonly AuthOptions _options;
        private int _counter;

        public FakeAccessTokenService(FixedTimeProvider clock, AuthOptions options)
        {
            _clock = clock;
            _options = options;
        }

        public AccessToken Create(AccountUser user)
        {
            _counter++;
            return new AccessToken(
                $"access-{user.Id}-{_counter}",
                _clock.GetUtcNow().UtcDateTime.AddMinutes(_options.AccessTokenMinutes));
        }
    }

    private sealed class FakeEmailSender : IEmailSender
    {
        public List<EmailMessage> Messages { get; } = [];

        public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            Messages.Add(message);
            return Task.CompletedTask;
        }
    }

    private sealed class FakeRefreshTokenRepository : IRefreshTokenRepository
    {
        public List<RefreshToken> Tokens { get; } = [];

        public Task AddAsync(RefreshToken token, CancellationToken cancellationToken)
        {
            Tokens.Add(token);
            return Task.CompletedTask;
        }

        public Task<RefreshToken?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken)
        {
            return Task.FromResult(Tokens.FirstOrDefault(token => token.TokenHash == tokenHash));
        }

        public Task RevokeAllActiveAsync(string userId, DateTime utcNow, CancellationToken cancellationToken)
        {
            foreach (var token in Tokens.Where(token =>
                         token.UserId == userId && token.RevokedAtUtc is null && token.ExpiresAtUtc > utcNow))
            {
                token.Revoke(utcNow);
            }

            return Task.CompletedTask;
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }

    private sealed class FakeAccountStore : IAccountStore
    {
        private readonly List<AccountUser> _users = [];
        private readonly Dictionary<string, string> _passwords = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, string> _resetTokens = new(StringComparer.OrdinalIgnoreCase);

        public int CreateCalls { get; private set; }

        public void SeedUser(AccountUser user, string password)
        {
            _users.Add(user);
            _passwords[user.Email] = password;
        }

        public void SetResetToken(string email, string token) => _resetTokens[email] = token;

        public string? PasswordOf(string email) => _passwords.GetValueOrDefault(email);

        public Task<AccountStoreResult> CreateAsync(
            string fullName,
            string email,
            string? phone,
            string password,
            CancellationToken cancellationToken)
        {
            CreateCalls++;
            if (FindByEmail(email) is not null)
            {
                return Task.FromResult(
                    AccountStoreResult.Fail(AccountError.Validation, "Ya existe una cuenta con ese correo electrónico."));
            }

            var user = new AccountUser(Guid.NewGuid().ToString(), fullName, email, phone, AppRoles.Cliente);
            SeedUser(user, password);
            return Task.FromResult(AccountStoreResult.Ok(user));
        }

        public Task<AccountUser?> CheckCredentialsAsync(string email, string password, CancellationToken cancellationToken)
        {
            var user = FindByEmail(email);
            var valid = user is not null
                && _passwords.TryGetValue(user.Email, out var stored)
                && stored == password;

            return Task.FromResult(valid ? user : null);
        }

        public Task<AccountUser?> FindByIdAsync(string userId, CancellationToken cancellationToken)
        {
            return Task.FromResult(_users.FirstOrDefault(user => user.Id == userId));
        }

        public Task<AccountUser?> FindByEmailAsync(string email, CancellationToken cancellationToken)
        {
            return Task.FromResult(FindByEmail(email));
        }

        public Task<AccountStoreResult> UpdateProfileAsync(
            string userId,
            string fullName,
            string? phone,
            CancellationToken cancellationToken)
        {
            var index = _users.FindIndex(user => user.Id == userId);
            if (index < 0)
            {
                return Task.FromResult(AccountStoreResult.Fail(AccountError.NotFound, "Usuario no encontrado."));
            }

            _users[index] = _users[index] with { FullName = fullName, Phone = phone };
            return Task.FromResult(AccountStoreResult.Ok(_users[index]));
        }

        public Task<AccountStoreResult> ChangePasswordAsync(
            string userId,
            string currentPassword,
            string newPassword,
            CancellationToken cancellationToken)
        {
            var user = _users.FirstOrDefault(candidate => candidate.Id == userId);
            if (user is null)
            {
                return Task.FromResult(AccountStoreResult.Fail(AccountError.NotFound, "Usuario no encontrado."));
            }

            if (!_passwords.TryGetValue(user.Email, out var stored) || stored != currentPassword)
            {
                return Task.FromResult(
                    AccountStoreResult.Fail(AccountError.Validation, "La contraseña actual no es correcta."));
            }

            _passwords[user.Email] = newPassword;
            return Task.FromResult(AccountStoreResult.Ok());
        }

        public Task<string?> CreatePasswordResetTokenAsync(string email, CancellationToken cancellationToken)
        {
            var token = FindByEmail(email) is not null && _resetTokens.TryGetValue(email, out var stored)
                ? stored
                : null;

            return Task.FromResult(token);
        }

        public Task<bool> ResetPasswordAsync(
            string email,
            string token,
            string newPassword,
            CancellationToken cancellationToken)
        {
            var user = FindByEmail(email);
            if (user is null
                || !_resetTokens.TryGetValue(email, out var expected)
                || !string.Equals(expected, token, StringComparison.Ordinal))
            {
                return Task.FromResult(false);
            }

            _passwords[user.Email] = newPassword;
            _resetTokens.Remove(email);
            return Task.FromResult(true);
        }

        private AccountUser? FindByEmail(string email)
        {
            return _users.FirstOrDefault(user => string.Equals(user.Email, email, StringComparison.OrdinalIgnoreCase));
        }
    }
}
