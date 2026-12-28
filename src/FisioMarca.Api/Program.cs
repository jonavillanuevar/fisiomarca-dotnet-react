using FisioMarca.Api.Security;
using FisioMarca.Application.Accounts;
using FisioMarca.Application.Admin;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.Catalog;
using FisioMarca.Application.Payments;
using FisioMarca.Infrastructure;
using FisioMarca.Infrastructure.Identity;
using FisioMarca.Infrastructure.Persistence;
using FisioMarca.Infrastructure.Persistence.Seed;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Controladores de la API (los endpoints viven en Controllers/).
builder.Services.AddControllers();

// OpenAPI: genera la especificación de la API.
builder.Services.AddOpenApi();

// Infraestructura: DbContext (SQL Server), Identity, JWT, refresh tokens y correo.
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);

// Casos de uso de la capa Application.
builder.Services.AddScoped<CatalogService>();
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<AppointmentService>();
builder.Services.AddScoped<DashboardService>();
builder.Services.AddScoped<AdminCatalogService>();
builder.Services.AddScoped<AdminAppointmentService>();
builder.Services.AddScoped<AdminClientService>();

// Limitador en memoria de intentos fallidos de login.
builder.Services.AddSingleton<LoginAttemptLimiter>();

// CORS limitado al origen del frontend (la SPA usa el proxy /api, así que es same-origin en la práctica).
var frontendUrl = builder.Configuration["App:FrontendUrl"] ?? "http://localhost:5173";
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
        policy.WithOrigins(frontendUrl.TrimEnd('/'))
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials());
});

var app = builder.Build();

// Al arrancar se aplican las migraciones pendientes y se siembran los datos iniciales.
// Ambas operaciones son idempotentes: si ya está todo, no cambian nada.
await using (var scope = app.Services.CreateAsyncScope())
{
    var services = scope.ServiceProvider;
    var dbContext = services.GetRequiredService<FisioMarcaDbContext>();
    await dbContext.Database.MigrateAsync();
    await DbSeeder.SeedAsync(dbContext);
    await DbSeeder.SeedHolidaysAsync(dbContext);
    await IdentitySeeder.SeedAsync(
        services.GetRequiredService<RoleManager<IdentityRole>>(),
        services.GetRequiredService<UserManager<AppUser>>());
    await DemoDataSeeder.SeedAsync(
        dbContext,
        services.GetRequiredService<UserManager<AppUser>>(),
        services.GetRequiredService<TimeProvider>());
}

// Detrás de nginx (Docker Compose) las cabeceras X-Forwarded-* se habilitan con
// ASPNETCORE_FORWARDEDHEADERS_ENABLED=true (ver docker-compose.yml y docker-compose.demo.yml).
// Así Request.IsHttps refleja el HTTPS original y la cookie de refresh se marca Secure.

// La documentación de la API solo se expone en desarrollo: /scalar/v1 (UI) y /openapi/v1.json.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

// Permite que los tests de integración arranquen la API con WebApplicationFactory<Program>.
public partial class Program { }
