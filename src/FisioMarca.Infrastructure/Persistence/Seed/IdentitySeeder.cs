using FisioMarca.Domain;
using FisioMarca.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace FisioMarca.Infrastructure.Persistence.Seed;

/// <summary>
/// Semilla idempotente de roles y cuentas demo. Las contraseñas son públicas por diseño
/// (solo para probar la demo) y están documentadas en el README; la interfaz no las muestra.
/// </summary>
public static class IdentitySeeder
{
    public const string AdminEmail = "admin@demo.com";
    public const string AdminPassword = "Admin1234";
    public const string ClientEmail = "cliente@demo.com";
    public const string ClientPassword = "Cliente1234";

    public static async Task SeedAsync(
        RoleManager<IdentityRole> roleManager,
        UserManager<AppUser> userManager,
        CancellationToken cancellationToken = default)
    {
        foreach (var role in new[] { AppRoles.Admin, AppRoles.Cliente })
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        await EnsureUserAsync(userManager, AdminEmail, "Administrador Demo", null, AdminPassword, AppRoles.Admin);
        await EnsureUserAsync(userManager, ClientEmail, "Cliente Demo", "999888777", ClientPassword, AppRoles.Cliente);
    }

    private static async Task EnsureUserAsync(
        UserManager<AppUser> userManager,
        string email,
        string fullName,
        string? phone,
        string password,
        string role)
    {
        if (await userManager.FindByEmailAsync(email) is not null)
        {
            return;
        }

        var user = new AppUser
        {
            UserName = email,
            Email = email,
            FullName = fullName,
            PhoneNumber = phone,
            EmailConfirmed = true
        };

        var createResult = await userManager.CreateAsync(user, password);
        if (!createResult.Succeeded)
        {
            throw new InvalidOperationException(
                $"No se pudo crear el usuario semilla {email}: " +
                string.Join(", ", createResult.Errors.Select(error => error.Code)));
        }

        var roleResult = await userManager.AddToRoleAsync(user, role);
        if (!roleResult.Succeeded)
        {
            throw new InvalidOperationException(
                $"No se pudo asignar el rol {role} al usuario semilla {email}: " +
                string.Join(", ", roleResult.Errors.Select(error => error.Code)));
        }
    }
}
