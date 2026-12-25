using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Accounts;

public interface IRefreshTokenRepository
{
    Task AddAsync(RefreshToken token, CancellationToken cancellationToken);

    Task<RefreshToken?> FindByHashAsync(string tokenHash, CancellationToken cancellationToken);

    /// <summary>Marca como revocados todos los refresh tokens activos del usuario y guarda los cambios.</summary>
    Task RevokeAllActiveAsync(string userId, DateTime utcNow, CancellationToken cancellationToken);

    Task SaveChangesAsync(CancellationToken cancellationToken);
}
