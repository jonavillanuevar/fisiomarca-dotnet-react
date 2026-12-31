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
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using System.Globalization;
using System.Threading.RateLimiting;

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

// Límites por IP para los endpoints anónimos de cuentas (frenan registros masivos, spam de
// correos de recuperación y fuerza bruta desde una misma dirección). Se pueden ajustar con
// App:RateLimit:AccountPerMinute (registro, recuperar y restablecer contraseña) y
// App:RateLimit:LoginPerMinute (login).
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(AccountRateLimitPolicies.Account, context => PerIpFixedWindow(context,
        PerMinuteLimit(builder.Configuration, "App:RateLimit:AccountPerMinute", 10)));
    options.AddPolicy(AccountRateLimitPolicies.Login, context => PerIpFixedWindow(context,
        PerMinuteLimit(builder.Configuration, "App:RateLimit:LoginPerMinute", 30)));
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            context.HttpContext.Response.Headers.RetryAfter =
                Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
        }

        await context.HttpContext.Response.WriteAsJsonAsync(
            new { message = "Demasiadas solicitudes. Espera un momento e inténtalo de nuevo." },
            cancellationToken);
    };
});

// HSTS (un año): el navegador recuerda que el sitio solo se visita por HTTPS. Solo se emite en
// respuestas HTTPS, así que no afecta el http://localhost de desarrollo.
builder.Services.AddHsts(options => options.MaxAge = TimeSpan.FromDays(365));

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

// En desarrollo se usa HTTP plano; fuera de él se activa HSTS (en MonsterASP la API termina
// HTTPS y en Docker/Caddy llega X-Forwarded-Proto, que ya está habilitado).
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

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

// IIS añade la cabecera X-Powered-By, que revela la tecnología del servidor; se quita siempre.
app.Use(async (context, next) =>
{
    context.Response.OnStarting(() =>
    {
        context.Response.Headers.Remove("X-Powered-By");
        return Task.CompletedTask;
    });
    await next();
});

// La web React se publica dentro de wwwroot al publicar la API (por ejemplo en MonsterASP).
// En Docker la sirve nginx y en desarrollo Vite, así que wwwroot no existe y este bloque se omite.
var spaIndexPath = app.Environment.WebRootPath is { Length: > 0 } webRoot
    ? Path.Combine(webRoot, "index.html")
    : null;
var servesSpa = spaIndexPath is not null && File.Exists(spaIndexPath);

// Detrás de nginx (Docker Compose) las cabeceras X-Forwarded-* se habilitan con
// ASPNETCORE_FORWARDEDHEADERS_ENABLED=true (ver docker-compose.yml y docker-compose.demo.yml).
// Así Request.IsHttps refleja el HTTPS original y la cookie de refresh se marca Secure.

// La documentación de la API solo se expone en desarrollo: /scalar/v1 (UI) y /openapi/v1.json.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

if (servesSpa)
{
    // Mismas cabeceras de seguridad que nginx (frontend/nginx.conf) cuando la SPA la sirve la API.
    app.Use(async (context, next) =>
    {
        context.Response.OnStarting(() =>
        {
            var headers = context.Response.Headers;
            headers["X-Content-Type-Options"] = "nosniff";
            headers["X-Frame-Options"] = "DENY";
            headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";
            headers["Content-Security-Policy"] =
                "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
                "img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; " +
                "frame-src https://www.google.com; frame-ancestors 'none'; base-uri 'self'; " +
                "form-action 'self'; object-src 'none'";
            return Task.CompletedTask;
        });
        await next();
    });

    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions
    {
        OnPrepareResponse = context =>
        {
            // Los assets de Vite llevan un hash en el nombre: caché de un año.
            // index.html se revalida siempre para que una nueva publicación se vea al instante.
            if (context.Context.Request.Path.StartsWithSegments("/assets"))
            {
                context.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable";
            }
            else if (context.File.Name.Equals("index.html", StringComparison.OrdinalIgnoreCase))
            {
                context.Context.Response.Headers.CacheControl = "no-cache";
            }
        }
    });
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();

if (servesSpa)
{
    // Fallback de la SPA: cualquier ruta que no sea un archivo ni /api devuelve index.html
    // para que React Router resuelva /servicios, /contacto, /admin, etc.
    // Las rutas /api desconocidas siguen respondiendo 404.
    app.MapFallback(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.Headers.CacheControl = "no-cache";
        await context.Response.SendFileAsync(spaIndexPath!);
    });
}

app.Run();

/// <summary>Ventana fija de un minuto por dirección IP (todas las peticiones comparten la ventana).</summary>
static RateLimitPartition<string> PerIpFixedWindow(HttpContext context, int permitLimit)
{
    var ip = context.Connection.RemoteIpAddress;
    if (ip is not null && ip.IsIPv4MappedToIPv6)
    {
        ip = ip.MapToIPv4();
    }

    return RateLimitPartition.GetFixedWindowLimiter(
        ip?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permitLimit,
            Window = TimeSpan.FromMinutes(1)
        });
}

static int PerMinuteLimit(IConfiguration configuration, string key, int defaultValue)
{
    return int.TryParse(configuration[key], out var limit) && limit is >= 1 and <= 10_000
        ? limit
        : defaultValue;
}

// Permite que los tests de integración arranquen la API con WebApplicationFactory<Program>.
public partial class Program { }

/// <summary>Nombres de las políticas de rate limiting por IP de los endpoints de cuentas.</summary>
public static class AccountRateLimitPolicies
{
    public const string Account = "account";

    public const string Login = "login";
}
