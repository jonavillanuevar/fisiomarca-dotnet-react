using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Testcontainers.MsSql;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Infraestructura compartida por los tests de integración:
/// 1. Levanta un SQL Server 2025 real en Docker con Testcontainers.
/// 2. Arranca la API con WebApplicationFactory apuntando a una base de pruebas propia.
/// Al arrancar la API se aplican las migraciones y el seed (igual que en producción).
/// </summary>
public sealed class ApiFixture : IAsyncLifetime
{
    private readonly MsSqlContainer _sqlServer = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2025-latest")
        .Build();

    public WebApplicationFactory<Program> Factory { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        await _sqlServer.StartAsync();

        // El contenedor expone la base "master"; usamos una base propia para los tests
        // y dejamos que EF Core la cree al aplicar las migraciones.
        var connectionStringBuilder = new SqlConnectionStringBuilder(_sqlServer.GetConnectionString())
        {
            InitialCatalog = "FisioMarcaTests",
            TrustServerCertificate = true
        };

        Factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, configuration) =>
            {
                configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:DefaultConnection"] = connectionStringBuilder.ConnectionString
                });
            });
        });

        // Fuerza el arranque del servidor de pruebas (migraciones + seed) antes de correr los tests.
        _ = Factory.Server;
    }

    public async Task DisposeAsync()
    {
        await Factory.DisposeAsync();
        await _sqlServer.DisposeAsync();
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "api-integration";
}
