using FisioMarca.Application.Accounts;
using FisioMarca.Domain;
using Microsoft.AspNetCore.Identity;

namespace FisioMarca.Infrastructure.Identity;

/// <summary>Adaptador de ASP.NET Core Identity para el puerto <see cref="IAccountStore"/>.</summary>
public sealed class IdentityAccountStore : IAccountStore
{
    private readonly UserManager<AppUser> _userManager;

    public IdentityAccountStore(UserManager<AppUser> userManager)
    {
        _userManager = userManager;
    }

    public async Task<AccountStoreResult> CreateAsync(
        string fullName,
        string email,
        string? phone,
        string password,
        CancellationToken cancellationToken)
    {
        var user = new AppUser
        {
            UserName = email,
            Email = email,
            FullName = fullName,
            PhoneNumber = phone
        };

        var createResult = await _userManager.CreateAsync(user, password);
        if (!createResult.Succeeded)
        {
            var isDuplicate = createResult.Errors.Any(error =>
                error.Code is "DuplicateEmail" or "DuplicateUserName");

            return AccountStoreResult.Fail(
                AccountError.Validation,
                isDuplicate
                    ? "Ya existe una cuenta con ese correo electrónico."
                    : "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.");
        }

        var roleResult = await _userManager.AddToRoleAsync(user, AppRoles.Cliente);
        if (!roleResult.Succeeded)
        {
            await _userManager.DeleteAsync(user);
            return AccountStoreResult.Fail(AccountError.Validation, "No se pudo asignar el rol de cliente.");
        }

        return AccountStoreResult.Ok(ToAccountUser(user, AppRoles.Cliente));
    }

    public async Task<AccountUser?> CheckCredentialsAsync(
        string email,
        string password,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null || !await _userManager.CheckPasswordAsync(user, password))
        {
            return null;
        }

        var roles = await _userManager.GetRolesAsync(user);
        return ToAccountUser(user, ResolveRole(roles));
    }

    public async Task<AccountUser?> FindByIdAsync(string userId, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null)
        {
            return null;
        }

        var roles = await _userManager.GetRolesAsync(user);
        return ToAccountUser(user, ResolveRole(roles));
    }

    public async Task<AccountUser?> FindByEmailAsync(string email, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            return null;
        }

        var roles = await _userManager.GetRolesAsync(user);
        return ToAccountUser(user, ResolveRole(roles));
    }

    public async Task<AccountStoreResult> UpdateProfileAsync(
        string userId,
        string fullName,
        string? phone,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null)
        {
            return AccountStoreResult.Fail(AccountError.NotFound, "Usuario no encontrado.");
        }

        user.FullName = fullName;
        user.PhoneNumber = phone;

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            return AccountStoreResult.Fail(
                AccountError.Validation,
                "No se pudieron guardar los cambios del perfil. Inténtalo de nuevo.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        return AccountStoreResult.Ok(ToAccountUser(user, ResolveRole(roles)));
    }

    public async Task<AccountStoreResult> ChangePasswordAsync(
        string userId,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user is null)
        {
            return AccountStoreResult.Fail(AccountError.NotFound, "Usuario no encontrado.");
        }

        var result = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        if (!result.Succeeded)
        {
            var wrongCurrent = result.Errors.Any(error => error.Code == "PasswordMismatch");
            return AccountStoreResult.Fail(
                AccountError.Validation,
                wrongCurrent
                    ? "La contraseña actual no es correcta."
                    : "No se pudo cambiar la contraseña. Verifica los requisitos.");
        }

        return AccountStoreResult.Ok();
    }

    public async Task<string?> CreatePasswordResetTokenAsync(string email, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);
        return user is null ? null : await _userManager.GeneratePasswordResetTokenAsync(user);
    }

    public async Task<bool> ResetPasswordAsync(
        string email,
        string token,
        string newPassword,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            return false;
        }

        var result = await _userManager.ResetPasswordAsync(user, token, newPassword);
        return result.Succeeded;
    }

    private static AccountUser ToAccountUser(AppUser user, string role)
    {
        return new AccountUser(user.Id, user.FullName, user.Email ?? string.Empty, user.PhoneNumber, role);
    }

    private static string ResolveRole(IList<string> roles)
    {
        if (roles.Contains(AppRoles.Admin))
        {
            return AppRoles.Admin;
        }

        return AppRoles.Cliente;
    }
}
