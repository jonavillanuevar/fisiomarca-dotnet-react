using FisioMarca.Application.Catalog;
using FisioMarca.Infrastructure;
using FisioMarca.Infrastructure.Persistence;
using FisioMarca.Infrastructure.Persistence.Seed;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Controladores de la API (los endpoints viven en Controllers/).
builder.Services.AddControllers();

// OpenAPI: genera la especificación de la API.
builder.Services.AddOpenApi();

// Infraestructura: DbContext (SQL Server) y repositorios.
builder.Services.AddInfrastructure(builder.Configuration);

// Casos de uso de la capa Application.
builder.Services.AddScoped<CatalogService>();

var app = builder.Build();

// Al arrancar se aplican las migraciones pendientes y se siembran los datos iniciales.
// Ambas operaciones son idempotentes: si ya está todo, no cambian nada.
await using (var scope = app.Services.CreateAsyncScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
    await dbContext.Database.MigrateAsync();
    await DbSeeder.SeedAsync(dbContext);
}

// La documentación de la API solo se expone en desarrollo: /scalar/v1 (UI) y /openapi/v1.json.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.MapControllers();

app.Run();

// Permite que los tests de integración arranquen la API con WebApplicationFactory<Program>.
public partial class Program { }
