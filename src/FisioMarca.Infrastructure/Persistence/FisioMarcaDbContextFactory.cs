using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>
/// Fábrica que usa `dotnet ef` en tiempo de diseño (por ejemplo, al crear migraciones).
/// No necesita conectarse de verdad a ninguna base: la cadena de abajo es un marcador de posición.
/// La aplicación real configura el DbContext en <see cref="DependencyInjection.AddInfrastructure"/>.
/// </summary>
public sealed class FisioMarcaDbContextFactory : IDesignTimeDbContextFactory<FisioMarcaDbContext>
{
    public FisioMarcaDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<FisioMarcaDbContext>()
            .UseSqlServer("Server=localhost;Database=FisioMarca_DesignTime;Trusted_Connection=True;TrustServerCertificate=True")
            .Options;

        return new FisioMarcaDbContext(options);
    }
}
