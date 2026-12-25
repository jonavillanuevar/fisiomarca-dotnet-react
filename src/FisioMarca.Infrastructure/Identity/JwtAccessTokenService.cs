using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FisioMarca.Application.Accounts;
using Microsoft.IdentityModel.Tokens;

namespace FisioMarca.Infrastructure.Identity;

/// <summary>Emite JWT de acceso de vida corta con el id, email, nombre y rol del usuario.</summary>
public sealed class JwtAccessTokenService : IAccessTokenService
{
    private readonly JwtOptions _jwtOptions;
    private readonly AuthOptions _authOptions;
    private readonly TimeProvider _timeProvider;
    private readonly JwtSecurityTokenHandler _handler = new();

    public JwtAccessTokenService(JwtOptions jwtOptions, AuthOptions authOptions, TimeProvider timeProvider)
    {
        _jwtOptions = jwtOptions;
        _authOptions = authOptions;
        _timeProvider = timeProvider;
    }

    public AccessToken Create(AccountUser user)
    {
        var now = _timeProvider.GetUtcNow().UtcDateTime;
        var expiresAtUtc = now.AddMinutes(_authOptions.AccessTokenMinutes);

        var claims = new[]
        {
            new Claim("sub", user.Id),
            new Claim("email", user.Email),
            new Claim("name", user.FullName),
            new Claim("role", user.Role),
            new Claim("jti", Guid.NewGuid().ToString())
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtOptions.SigningKey)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtOptions.Issuer,
            audience: _jwtOptions.Audience,
            claims: claims,
            notBefore: now,
            expires: expiresAtUtc,
            signingCredentials: credentials);

        return new AccessToken(_handler.WriteToken(token), expiresAtUtc);
    }
}
