namespace FisioMarca.Api.Security;

/// <summary>Cookie HttpOnly que transporta el refresh token y solo se envía a /api/auth.</summary>
public static class AuthCookies
{
    public const string Name = "fisiomarca_refresh";
    public const string Path = "/api/auth";

    public static void Set(HttpRequest request, HttpResponse response, string token, DateTime expiresAtUtc)
    {
        response.Cookies.Append(Name, token, CreateOptions(request));
    }

    public static void Clear(HttpRequest request, HttpResponse response)
    {
        response.Cookies.Append(Name, string.Empty, new CookieOptions
        {
            HttpOnly = true,
            Secure = request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Path = Path,
            Expires = DateTimeOffset.UnixEpoch,
            MaxAge = TimeSpan.Zero,
            IsEssential = true
        });
    }

    private static CookieOptions CreateOptions(HttpRequest request)
    {
        return new CookieOptions
        {
            HttpOnly = true,
            Secure = request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Path = Path,
            IsEssential = true
        };
    }
}
