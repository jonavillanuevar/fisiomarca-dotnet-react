using FisioMarca.Application.DTOs;

namespace FisioMarca.Application.Accounts;

public static class AccountMappings
{
    public static UserProfileDto ToDto(this AccountUser user) => new(
        user.Id,
        user.FullName,
        user.Email,
        user.Phone,
        user.Role);

    public static AuthResponse ToResponse(this AuthSession session) => new(
        session.AccessToken,
        session.AccessTokenExpiresAtUtc,
        session.User.ToDto());
}
