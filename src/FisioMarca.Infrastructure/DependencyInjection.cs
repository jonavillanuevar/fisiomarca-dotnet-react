using FisioMarca.Application.Catalog;
using FisioMarca.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FisioMarca.Infrastructure;

/// <summary>
/// Registro de los servicios de Infrastructure en el contenedor de dependencias.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Falta la cadena de conexión 'DefaultConnection'. " +
                "En local se configura con user-secrets; en Docker, con la variable de entorno ConnectionStrings__DefaultConnection.");

        services.AddDbContext<FisioMarcaDbContext>(options =>
            options.UseSqlServer(connectionString));

        services.AddScoped<IServiceRepository, ServiceRepository>();

        return services;
    }
}
