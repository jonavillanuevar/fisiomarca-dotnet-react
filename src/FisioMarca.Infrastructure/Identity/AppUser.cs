using Microsoft.AspNetCore.Identity;

namespace FisioMarca.Infrastructure.Identity;

/// <summary>Usuario de ASP.NET Core Identity con el nombre visible del cliente o administrador.</summary>
public sealed class AppUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
}
