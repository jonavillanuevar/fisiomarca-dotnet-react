using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using FisioMarca.Api.Security;
using FisioMarca.Application.Accounts;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración de cuentas y seguridad:
/// HTTP real -> controlador -> AccountService -> Identity/EF Core -> SQL Server 2025.
/// </summary>
[Collection(ApiCollection.Name)]
public class AccountEndpointsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    private readonly ApiFixture _fixture;

    public AccountEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Register_ValidData_CreatesClientWithRole_AutoLogsIn_AndRejectsDuplicateEmailIgnoringCase()
    {
        using var client = CreateClient();
        var email = UniqueEmail("registro");

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "  Ana   Pérez ",
                email = email.ToUpperInvariant(),
                phone = " 999888777 ",
                password = "Password1",
                confirmPassword = "Password1"
            }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var auth = JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions);
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth.AccessToken));
        Assert.True(auth.ExpiresAtUtc > DateTime.UtcNow);
        Assert.Equal("Ana Pérez", auth.User.FullName);
        Assert.Equal(email.ToLowerInvariant(), auth.User.Email);
        Assert.Equal("999888777", auth.User.Phone);
        Assert.Equal(AppRoles.Cliente, auth.User.Role);

        var setCookie = GetRefreshSetCookie(response);
        Assert.Contains("httponly", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains($"path={AuthCookies.Path}", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=lax", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(auth.AccessToken, setCookie);

        // El registro inicia sesión: la cookie de refresh ya sirve para renovar.
        var refresh = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: ExtractRefreshCookie(response)));
        Assert.Equal(HttpStatusCode.OK, refresh.StatusCode);

        var duplicate = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "Otra Persona",
                email = email.ToUpperInvariant(),
                password = "Password1",
                confirmPassword = "Password1"
            }));
        var duplicateBody = await duplicate.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        Assert.Contains("Ya existe una cuenta", duplicateBody);
    }

    [Theory]
    [InlineData("Corta1")]
    [InlineData("sinmayuscula1")]
    [InlineData("SINMINUSCULA1")]
    [InlineData("SinDigitos")]
    public async Task Register_WithInvalidPassword_ReturnsBadRequest_AndDoesNotCreateAccount(string password)
    {
        using var client = CreateClient();
        var email = UniqueEmail("invalido");

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "Usuario Prueba",
                email,
                password,
                confirmPassword = password
            }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var login = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email, password = "Password1" }));
        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);
    }

    [Fact]
    public async Task Register_WithMismatchedConfirmation_ReturnsBadRequest()
    {
        using var client = CreateClient();

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "Usuario Prueba",
                email = UniqueEmail("confirmacion"),
                password = "Password1",
                confirmPassword = "Password2"
            }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("no coinciden", body);
    }

    [Fact]
    public async Task Login_ValidDemoAccounts_ReturnExpectedRoles_AndInvalidCredentialsReturnUnauthorized()
    {
        using var client = CreateClient();

        var admin = await LoginAsync(client, "admin@demo.com", "Admin1234");
        Assert.Equal(AppRoles.Admin, admin.Auth.User.Role);
        Assert.Equal("Administrador Demo", admin.Auth.User.FullName);

        var clientSession = await LoginAsync(client, "cliente@demo.com", "Cliente1234");
        Assert.Equal(AppRoles.Cliente, clientSession.Auth.User.Role);
        Assert.Equal("Cliente Demo", clientSession.Auth.User.FullName);

        var invalid = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email = UniqueEmail("nadie"), password = "WrongPassword1" }));
        var invalidBody = await invalid.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, invalid.StatusCode);
        Assert.Contains("Correo o contraseña incorrectos", invalidBody);
    }

    [Fact]
    public async Task Refresh_RotatesCookie_RejectsReuse_AndLogoutRevokesSession()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);

        var firstRefresh = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: session.Cookie));
        Assert.Equal(HttpStatusCode.OK, firstRefresh.StatusCode);
        var rotatedCookie = ExtractRefreshCookie(firstRefresh);
        Assert.NotEqual(session.Cookie, rotatedCookie);

        // Reutilizar la cookie anterior (ya rotada) debe rechazarse.
        var reuse = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: session.Cookie));
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.StatusCode);

        // La cookie nueva sigue siendo válida y vuelve a rotar.
        var secondRefresh = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: rotatedCookie));
        Assert.Equal(HttpStatusCode.OK, secondRefresh.StatusCode);
        var thirdCookie = ExtractRefreshCookie(secondRefresh);
        Assert.NotEqual(rotatedCookie, thirdCookie);

        var logout = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/logout",
            cookie: thirdCookie));
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        Assert.Contains("max-age=0", GetRefreshSetCookie(logout), StringComparison.OrdinalIgnoreCase);

        var afterLogout = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: thirdCookie));
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task ForgotPassword_GenericResponse_ExistsOrNot_AndSendsEmailOnlyForExistingAccount()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        _fixture.EmailSender.Clear();

        var existing = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = session.Email.ToUpperInvariant() }));
        var existingBody = await existing.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.Accepted, existing.StatusCode);
        Assert.Contains("Si el correo está registrado", existingBody);
        var email = Assert.Single(_fixture.EmailSender.Messages);
        Assert.Equal(session.Email, email.ToEmail);
        Assert.Equal(session.Auth.User.FullName, email.ToName);
        var (_, token) = ExtractResetLink(email);
        Assert.False(string.IsNullOrWhiteSpace(token));

        var unknown = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = UniqueEmail("nadie") }));
        var unknownBody = await unknown.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.Accepted, unknown.StatusCode);
        Assert.Equal(existingBody, unknownBody);
        Assert.Single(_fixture.EmailSender.Messages);

        var invalid = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = "no-es-correo" }));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.Single(_fixture.EmailSender.Messages);
    }

    [Fact]
    public async Task ResetPassword_ValidToken_ChangesPassword_RevokesSessions_AndRejectsReuseOrInvalidToken()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        _fixture.EmailSender.Clear();

        var forgot = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = session.Email }));
        Assert.Equal(HttpStatusCode.Accepted, forgot.StatusCode);
        var (email, token) = ExtractResetLink(Assert.Single(_fixture.EmailSender.Messages));

        var reset = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/reset-password",
            new { email, token, newPassword = "NewPassword1", confirmPassword = "NewPassword1" }));

        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);
        Assert.Contains("max-age=0", GetRefreshSetCookie(reset), StringComparison.OrdinalIgnoreCase);

        // Las sesiones anteriores quedan revocadas.
        var oldRefresh = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: session.Cookie));
        Assert.Equal(HttpStatusCode.Unauthorized, oldRefresh.StatusCode);

        // La contraseña anterior ya no sirve; la nueva sí.
        var oldLogin = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email = session.Email, password = session.Password }));
        Assert.Equal(HttpStatusCode.Unauthorized, oldLogin.StatusCode);

        var newLogin = await LoginAsync(client, session.Email, "NewPassword1");
        Assert.Equal(session.Auth.User.Id, newLogin.Auth.User.Id);

        // El mismo token no puede reutilizarse; uno inválido tampoco.
        var reuse = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/reset-password",
            new { email, token, newPassword = "AnotherPassword1", confirmPassword = "AnotherPassword1" }));
        Assert.Equal(HttpStatusCode.BadRequest, reuse.StatusCode);

        var invalid = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/reset-password",
            new
            {
                email,
                token = "token-invalido",
                newPassword = "AnotherPassword1",
                confirmPassword = "AnotherPassword1"
            }));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    }

    [Fact]
    public async Task ResetPassword_WithExpiredToken_ReturnsBadRequest()
    {
        using var factory = _fixture.CreateFactory(new Dictionary<string, string?>
        {
            // 0,005 minutos = 0,3 segundos: el token vence antes de usarlo en el test.
            ["Auth:PasswordResetTokenMinutes"] = "0.005"
        });
        using var client = CreateClient(factory);
        using (var scope = factory.Services.CreateScope())
        {
            // Comprueba que el override de configuración llega al proveedor de tokens de Identity.
            var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
            Assert.Equal("0.005", configuration["Auth:PasswordResetTokenMinutes"]);
            var tokenOptions = scope.ServiceProvider
                .GetRequiredService<IOptions<DataProtectionTokenProviderOptions>>()
                .Value;
            Assert.Equal(TimeSpan.FromSeconds(0.3), tokenOptions.TokenLifespan);
        }

        var session = await RegisterAsync(client);
        _fixture.EmailSender.Clear();

        var forgot = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = session.Email }));
        Assert.Equal(HttpStatusCode.Accepted, forgot.StatusCode);
        var (email, token) = ExtractResetLink(Assert.Single(_fixture.EmailSender.Messages));

        await Task.Delay(TimeSpan.FromMilliseconds(1500));

        var reset = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/reset-password",
            new { email, token, newPassword = "NewPassword1", confirmPassword = "NewPassword1" }));

        Assert.Equal(HttpStatusCode.BadRequest, reset.StatusCode);
    }

    [Fact]
    public async Task Profile_RequiresAuth_UpdatesOnlyCurrentUser_AndAdminEndpointReturns403ForClients()
    {
        using var client = CreateClient();

        var unauthenticatedProfile = await client.GetAsync("/api/profile");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthenticatedProfile.StatusCode);

        var unauthenticatedAdmin = await client.GetAsync("/api/admin/health");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthenticatedAdmin.StatusCode);

        var first = await RegisterAsync(client, fullName: "Usuario Uno", phone: "999111222");
        var second = await RegisterAsync(client, fullName: "Usuario Dos");

        var getOwn = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/profile",
            accessToken: first.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, getOwn.StatusCode);
        var ownProfile = await getOwn.Content.ReadFromJsonAsync<UserProfileDto>();
        Assert.NotNull(ownProfile);
        Assert.Equal("Usuario Uno", ownProfile.FullName);
        Assert.Equal("999111222", ownProfile.Phone);

        // Aunque se manipule la query con el id del otro usuario, solo se actualiza el usuario del JWT.
        var update = await client.SendAsync(Request(
            HttpMethod.Put,
            $"/api/profile?userId={second.Auth.User.Id}",
            new { fullName = "  Usuario Uno Editado ", phone = " +51 999 111 222 " },
            accessToken: first.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);
        var updated = await update.Content.ReadFromJsonAsync<UserProfileDto>();
        Assert.NotNull(updated);
        Assert.Equal("Usuario Uno Editado", updated.FullName);
        Assert.Equal("+51 999 111 222", updated.Phone);

        var otherProfileResponse = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/profile",
            accessToken: second.Auth.AccessToken));
        var otherProfile = await otherProfileResponse.Content.ReadFromJsonAsync<UserProfileDto>();
        Assert.NotNull(otherProfile);
        Assert.Equal("Usuario Dos", otherProfile.FullName);
        Assert.Null(otherProfile.Phone);

        // No existe acceso a un perfil por id ajeno: la ruta ni siquiera está expuesta (404).
        var foreignProfile = await client.SendAsync(Request(
            HttpMethod.Get,
            $"/api/profile/{first.Auth.User.Id}",
            accessToken: second.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, foreignProfile.StatusCode);

        var forbidden = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/health",
            accessToken: first.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        var admin = await LoginAsync(client, "admin@demo.com", "Admin1234");
        var allowed = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/health",
            accessToken: admin.Auth.AccessToken));
        var allowedBody = await allowed.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
        Assert.Contains("admin", allowedBody);
    }

    [Fact]
    public async Task ChangePassword_RequiresCurrentPassword_AndClosesAllSessions()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);

        var wrongCurrent = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/profile/change-password",
            new { currentPassword = "Incorrecta1", newPassword = "NewPassword1", confirmPassword = "NewPassword1" },
            accessToken: session.Auth.AccessToken));
        var wrongBody = await wrongCurrent.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.BadRequest, wrongCurrent.StatusCode);
        Assert.Contains("contraseña actual", wrongBody);

        // La sesión sigue activa tras un intento fallido.
        var stillActive = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: session.Cookie));
        Assert.Equal(HttpStatusCode.OK, stillActive.StatusCode);
        var rotatedCookie = ExtractRefreshCookie(stillActive);

        var changed = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/profile/change-password",
            new { currentPassword = "Password1", newPassword = "NewPassword1", confirmPassword = "NewPassword1" },
            accessToken: session.Auth.AccessToken));

        Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
        Assert.Contains("max-age=0", GetRefreshSetCookie(changed), StringComparison.OrdinalIgnoreCase);

        var oldRefresh = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/refresh",
            cookie: rotatedCookie));
        Assert.Equal(HttpStatusCode.Unauthorized, oldRefresh.StatusCode);

        var oldLogin = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email = session.Email, password = session.Password }));
        Assert.Equal(HttpStatusCode.Unauthorized, oldLogin.StatusCode);

        var newLogin = await LoginAsync(client, session.Email, "NewPassword1");
        Assert.Equal(session.Auth.User.Id, newLogin.Auth.User.Id);
    }

    [Fact]
    public async Task Login_AfterFiveFailedAttempts_ReturnsTooManyRequestsWithRetryAfter()
    {
        using var client = CreateClient();
        var email = UniqueEmail("bloqueo");

        for (var attempt = 1; attempt <= 5; attempt++)
        {
            var failed = await client.SendAsync(Request(
                HttpMethod.Post,
                "/api/auth/login",
                new { email, password = "WrongPassword1" }));
            Assert.Equal(HttpStatusCode.Unauthorized, failed.StatusCode);
        }

        var blocked = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email, password = "WrongPassword1" }));

        Assert.Equal(HttpStatusCode.TooManyRequests, blocked.StatusCode);
        Assert.True(blocked.Headers.TryGetValues("Retry-After", out var retryAfterValues));
        var retryAfter = int.Parse(Assert.Single(retryAfterValues));
        Assert.True(retryAfter > 0);
        Assert.Contains("Demasiados intentos", await blocked.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task AuthEndpoints_AreRateLimitedPerIp_WhenTheConfiguredLimitIsExceeded()
    {
        using var factory = _fixture.CreateFactory(new Dictionary<string, string?>
        {
            ["App:RateLimit:AccountPerMinute"] = "3",
            ["App:RateLimit:LoginPerMinute"] = "3"
        });
        using var client = CreateClient(factory);

        // Registro, recuperación y restablecimiento comparten el mismo tope por IP.
        for (var attempt = 1; attempt <= 3; attempt++)
        {
            var accepted = await client.SendAsync(Request(
                HttpMethod.Post,
                "/api/auth/forgot-password",
                new { email = UniqueEmail("limite") }));
            Assert.Equal(HttpStatusCode.Accepted, accepted.StatusCode);
        }

        var limitedAccount = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/forgot-password",
            new { email = UniqueEmail("limite") }));
        Assert.Equal(HttpStatusCode.TooManyRequests, limitedAccount.StatusCode);
        Assert.True(limitedAccount.Headers.TryGetValues("Retry-After", out var accountRetryAfter));
        Assert.True(int.Parse(Assert.Single(accountRetryAfter)) > 0);
        Assert.Contains("Demasiadas solicitudes", await limitedAccount.Content.ReadAsStringAsync());

        // El login tiene su propio contador, independiente del de cuentas.
        for (var attempt = 1; attempt <= 3; attempt++)
        {
            var failed = await client.SendAsync(Request(
                HttpMethod.Post,
                "/api/auth/login",
                new { email = UniqueEmail("limite-login"), password = "WrongPassword1" }));
            Assert.Equal(HttpStatusCode.Unauthorized, failed.StatusCode);
        }

        var limitedLogin = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email = UniqueEmail("limite-login"), password = "WrongPassword1" }));
        Assert.Equal(HttpStatusCode.TooManyRequests, limitedLogin.StatusCode);

        // El resto de la API no se ve afectado por estos límites.
        var services = await client.GetAsync("/api/services");
        Assert.Equal(HttpStatusCode.OK, services.StatusCode);
    }

    private HttpClient CreateClient(WebApplicationFactory<Program>? factory = null)
    {
        var target = factory ?? _fixture.Factory;
        return target.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private static async Task<RegisteredSession> RegisterAsync(
        HttpClient client,
        string? fullName = null,
        string? phone = null,
        string password = "Password1")
    {
        var email = UniqueEmail("usuario");
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = fullName ?? "Usuario Prueba",
                email,
                phone,
                password,
                confirmPassword = password
            }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var auth = Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));

        return new RegisteredSession(email, password, auth, ExtractRefreshCookie(response));
    }

    private static async Task<(AuthResponse Auth, string Cookie)> LoginAsync(
        HttpClient client,
        string email,
        string password)
    {
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email, password }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));

        return (auth, ExtractRefreshCookie(response));
    }

    private static HttpRequestMessage Request(
        HttpMethod method,
        string url,
        object? body = null,
        string? accessToken = null,
        string? cookie = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        if (!string.IsNullOrEmpty(accessToken))
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        }

        if (!string.IsNullOrEmpty(cookie))
        {
            request.Headers.TryAddWithoutValidation("Cookie", cookie);
        }

        return request;
    }

    private static string GetRefreshSetCookie(HttpResponseMessage response)
    {
        Assert.True(response.Headers.TryGetValues("Set-Cookie", out var values));
        return values.First(value => value.StartsWith(AuthCookies.Name + "=", StringComparison.Ordinal));
    }

    private static string ExtractRefreshCookie(HttpResponseMessage response)
    {
        var setCookie = GetRefreshSetCookie(response);
        var cookiePair = setCookie.Split(';', 2)[0];
        Assert.False(string.IsNullOrWhiteSpace(cookiePair[(AuthCookies.Name.Length + 1)..]));
        return cookiePair;
    }

    private static (string Email, string Token) ExtractResetLink(EmailMessage message)
    {
        var match = Regex.Match(
            message.TextBody,
            @"https?://[^\s]+/restablecer-password\?email=([^&\s]+)&token=([^\s]+)");

        Assert.True(match.Success, "No se encontró el enlace de recuperación en el correo.");
        return (Uri.UnescapeDataString(match.Groups[1].Value), Uri.UnescapeDataString(match.Groups[2].Value));
    }

    private static string UniqueEmail(string prefix)
    {
        return $"{prefix}-{Guid.NewGuid():N}@example.com";
    }

    private sealed record RegisteredSession(string Email, string Password, AuthResponse Auth, string Cookie);
}
