using FisioMarca.Application.Accounts;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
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
    private const string TestJwtKey = "test-signing-key-fisiomarca-0123456789-abcdefghijklmnopqrstuvwxyz";

    private readonly MsSqlContainer _sqlServer = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2025-latest")
        .Build();

    private SqlConnectionStringBuilder _connectionStringBuilder = null!;

    public WebApplicationFactory<Program> Factory { get; private set; } = null!;

    public TestEmailSender EmailSender { get; } = new();

    public async Task InitializeAsync()
    {
        await _sqlServer.StartAsync();

        // El contenedor expone la base "master"; usamos una base propia para los tests
        // y dejamos que EF Core la cree al aplicar las migraciones.
        _connectionStringBuilder = new SqlConnectionStringBuilder(_sqlServer.GetConnectionString())
        {
            InitialCatalog = "FisioMarcaTests",
            TrustServerCertificate = true
        };

        Factory = CreateFactory();
        _ = Factory.Server;
    }

    /// <summary>Crea una API de pruebas adicional sobre la misma base, con configuración extra opcional.</summary>
    public WebApplicationFactory<Program> CreateFactory(IDictionary<string, string?>? overrides = null)
    {
        var settings = new Dictionary<string, string?>
        {
            ["ConnectionStrings:DefaultConnection"] = _connectionStringBuilder.ConnectionString,
            ["Jwt:Key"] = TestJwtKey,
            ["Jwt:Issuer"] = "FisioMarca",
            ["Jwt:Audience"] = "FisioMarca",
            ["App:FrontendUrl"] = "http://localhost:5173"
        };

        if (overrides is not null)
        {
            foreach (var (key, value) in overrides)
            {
                settings[key] = value;
            }
        }

        return new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, configuration) =>
            {
                configuration.AddInMemoryCollection(settings);
            });

            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IEmailSender>();
                services.AddSingleton<IEmailSender>(EmailSender);
            });
        });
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
