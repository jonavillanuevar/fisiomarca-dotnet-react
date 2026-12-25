namespace FisioMarca.Application.Accounts;

public interface IAccessTokenService
{
    AccessToken Create(AccountUser user);
}
