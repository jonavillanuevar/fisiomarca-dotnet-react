using System.Globalization;
using System.Text;
using FisioMarca.Application.Accounts;
using FisioMarca.Application.Admin;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.Catalog;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Infrastructure.Email;
using FisioMarca.Infrastructure.Identity;
using FisioMarca.Infrastructure.Payments;
using FisioMarca.Infrastructure.Persistence;
using FisioMarca.Infrastructure.Reports;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FisioMarca.Infrastructure;

/// <summary>
/// Registro de los servicios de Infrastructure en el contenedor de dependencias:
/// EF Core/SQL Server, Identity, JWT, refresh tokens y envío de correo.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Falta la cadena de conexión 'DefaultConnection'. " +
                "En local se configura con user-secrets; en Docker, con la variable de entorno ConnectionStrings__DefaultConnection.");

        services.AddDbContext<FisioMarcaDbContext>(options =>
            options.UseSqlServer(connectionString));

        services.AddScoped<IServiceRepository, ServiceRepository>();
        services.AddScoped<IAppointmentRepository, AppointmentRepository>();
        services.AddScoped<IDashboardRepository, DashboardRepository>();
        services.AddScoped<IAdminCatalogRepository, AdminCatalogRepository>();
        services.AddScoped<IAdminAppointmentRepository, AdminAppointmentRepository>();
        services.AddScoped<IAdminClientRepository, AdminClientRepository>();
        services.AddScoped<IAdminReportExporter, AdminReportExporter>();
        services.AddScoped<IPaymentOrderRepository, PaymentOrderRepository>();

        AddAuthOptions(services, configuration);
        AddPayments(services, configuration, environment);
        AddIdentityAndJwt(services, configuration);

        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddSingleton<IAccessTokenService, JwtAccessTokenService>();
        AddEmailSender(services, configuration);

        return services;
    }

    private static void AddAuthOptions(IServiceCollection services, IConfiguration configuration)
    {
        var accessTokenMinutes = int.TryParse(configuration["Auth:AccessTokenMinutes"], out var minutes) && minutes > 0
            ? minutes
            : 15;
        var refreshTokenDays = int.TryParse(configuration["Auth:RefreshTokenDays"], out var days) && days > 0
            ? days
            : 7;
        var frontendUrl = configuration["App:FrontendUrl"];

        services.AddSingleton(new AuthOptions
        {
            AccessTokenMinutes = accessTokenMinutes,
            RefreshTokenDays = refreshTokenDays
        });
        services.AddSingleton(new AppOptions
        {
            FrontendUrl = string.IsNullOrWhiteSpace(frontendUrl) ? "http://localhost:5173" : frontendUrl.TrimEnd('/')
        });
        services.AddSingleton<TimeProvider>(TimeProvider.System);

        var timeZoneId = configuration["App:TimeZone"];
        services.AddSingleton(new BookingOptions
        {
            TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "America/Lima" : timeZoneId
        });
    }

    /// <summary>
    /// Elige el proveedor de pagos según Payments:Provider (Fake en desarrollo/tests,
    /// MercadoPago con credenciales en .env/user-secrets en real). El Fake se rechaza en
    /// Production salvo que se habilite explícitamente para una demo local sin internet.
    /// </summary>
    private static void AddPayments(
        IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var configuredProvider = configuration["Payments:Provider"];
        var provider = string.IsNullOrWhiteSpace(configuredProvider)
            ? (environment.IsDevelopment() ? PaymentGatewayNames.Fake : PaymentGatewayNames.MercadoPago)
            : configuredProvider.Trim();
        var isFake = provider.Equals(PaymentGatewayNames.Fake, StringComparison.OrdinalIgnoreCase);
        var isMercadoPago = provider.Equals(PaymentGatewayNames.MercadoPago, StringComparison.OrdinalIgnoreCase);
        if (!isFake && !isMercadoPago)
        {
            throw new InvalidOperationException(
                "Payments:Provider no es válido. Usa 'Fake' (desarrollo/tests) o 'MercadoPago' (real).");
        }

        var allowFakeInProduction =
            bool.TryParse(configuration["Payments:AllowFakeInProduction"], out var allow) && allow;
        if (environment.IsProduction() && isFake && !allowFakeInProduction)
        {
            throw new InvalidOperationException(
                "El proveedor de pagos Fake no está permitido en Production. " +
                "Configura Payments:Provider=MercadoPago con credenciales reales.");
        }

        var accessToken = FirstNonEmpty(
            configuration["Payments:MercadoPago:AccessToken"],
            configuration["MERCADOPAGO_ACCESS_TOKEN"]) ?? string.Empty;
        var webhookSecret = FirstNonEmpty(
            configuration["Payments:MercadoPago:WebhookSecret"],
            configuration["MERCADOPAGO_WEBHOOK_SECRET"],
            configuration["Payments:WebhookSecret"]) ?? string.Empty;
        var baseUrl = FirstNonEmpty(
            configuration["Payments:MercadoPago:BaseUrl"],
            configuration["MERCADOPAGO_BASE_URL"]) ?? "https://api.mercadopago.com";

        if (isMercadoPago && (string.IsNullOrWhiteSpace(accessToken) || string.IsNullOrWhiteSpace(webhookSecret)))
        {
            throw new InvalidOperationException(
                "Para usar Mercado Pago configura el Access Token y el secreto del webhook en " +
                "Payments:MercadoPago:AccessToken y Payments:MercadoPago:WebhookSecret " +
                "(o las variables MERCADOPAGO_ACCESS_TOKEN y MERCADOPAGO_WEBHOOK_SECRET).");
        }

        var mercadoPagoOptions = new MercadoPagoOptions
        {
            AccessToken = accessToken,
            WebhookSecret = webhookSecret,
            BaseUrl = baseUrl.TrimEnd('/')
        };
        services.AddSingleton(mercadoPagoOptions);
        services.AddSingleton<IPaymentWebhookVerifier>(new MercadoPagoWebhookVerifier(mercadoPagoOptions));

        if (isFake)
        {
            services.AddSingleton<FakePaymentGateway>();
            services.AddSingleton<IPaymentGateway>(sp => sp.GetRequiredService<FakePaymentGateway>());
            services.AddSingleton<IPaymentSimulator>(sp => sp.GetRequiredService<FakePaymentGateway>());
        }
        else
        {
            services.AddHttpClient<MercadoPagoPaymentGateway>(client =>
            {
                client.BaseAddress = new Uri(baseUrl.TrimEnd('/') + "/");
                client.Timeout = TimeSpan.FromSeconds(15);
            });
            services.AddTransient<IPaymentGateway>(sp => sp.GetRequiredService<MercadoPagoPaymentGateway>());
        }

        var frontendUrl = FirstNonEmpty(
            configuration["Payments:FrontendUrl"],
            configuration["App:FrontendUrl"]) ?? "http://localhost:5173";
        var holdMinutes = int.TryParse(configuration["Payments:HoldMinutes"], out var hold) && hold is >= 1 and <= 120
            ? hold
            : PaymentRules.HoldMinutes;
        var checkInterval = int.TryParse(configuration["Payments:ExpirationCheckIntervalSeconds"], out var seconds) &&
                            seconds is >= 5 and <= 300
            ? seconds
            : 30;

        services.AddSingleton(new PaymentOptions
        {
            Provider = isFake ? PaymentGatewayNames.Fake : PaymentGatewayNames.MercadoPago,
            HoldMinutes = holdMinutes,
            FrontendUrl = frontendUrl.TrimEnd('/'),
            ExpirationCheckIntervalSeconds = checkInterval
        });
        services.AddHostedService<PaymentExpirationWorker>();
    }

    private static string? FirstNonEmpty(params string?[] values) =>
        values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value))?.Trim();

    private static void AddIdentityAndJwt(IServiceCollection services, IConfiguration configuration)
    {
        services.AddDataProtection();
        services.AddIdentityCore<AppUser>(options =>
            {
                options.Password.RequiredLength = AccountRules.PasswordMinLength;
                options.Password.RequireUppercase = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireDigit = true;
                options.Password.RequireNonAlphanumeric = false;
                options.User.RequireUniqueEmail = true;
            })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<FisioMarcaDbContext>()
            .AddDefaultTokenProviders();

        // El enlace de recuperación de contraseña vence a las 2 horas (configurable para tests).
        // Se lee la configuración final del contenedor para respetar overrides de WebApplicationFactory.
        services.AddOptions<DataProtectionTokenProviderOptions>()
            .Configure<IConfiguration>((options, runtimeConfiguration) =>
            {
                var configured = runtimeConfiguration["Auth:PasswordResetTokenMinutes"];
                var resetTokenMinutes =
                    double.TryParse(configured, NumberStyles.Float, CultureInfo.InvariantCulture, out var parsedMinutes)
                    && parsedMinutes > 0
                        ? parsedMinutes
                        : 120;
                options.TokenLifespan = TimeSpan.FromMinutes(resetTokenMinutes);
            });

        services.AddScoped<IAccountStore, IdentityAccountStore>();

        var signingKey = configuration["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(signingKey) || Encoding.UTF8.GetByteCount(signingKey) < 32)
        {
            throw new InvalidOperationException(
                "Falta configurar 'Jwt:Key' con al menos 32 bytes. " +
                "En local se configura con user-secrets; en Docker, con la variable de entorno JWT_KEY.");
        }

        var jwtOptions = new JwtOptions
        {
            Issuer = configuration["Jwt:Issuer"] ?? "FisioMarca",
            Audience = configuration["Jwt:Audience"] ?? "FisioMarca",
            SigningKey = signingKey
        };
        services.AddSingleton(jwtOptions);

        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey));

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                // Los claims viajan con sus nombres estándar: sub, email, name y role.
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwtOptions.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwtOptions.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = securityKey,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = "name",
                    RoleClaimType = "role"
                };
            });
        services.AddAuthorization();
    }

    private static void AddEmailSender(IServiceCollection services, IConfiguration configuration)
    {
        var host = configuration["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(host))
        {
            // Sin SMTP configurado (desarrollo/tests): el correo se registra en el log.
            services.AddScoped<IEmailSender, LoggingEmailSender>();
            return;
        }

        var smtpOptions = new SmtpOptions
        {
            Host = host,
            Port = int.TryParse(configuration["Smtp:Port"], out var port) && port > 0 ? port : 587,
            User = configuration["Smtp:User"] ?? string.Empty,
            Password = configuration["Smtp:Password"] ?? string.Empty,
            FromEmail = configuration["Smtp:FromEmail"] ?? "no-reply@fisiomarca.local",
            FromName = configuration["Smtp:FromName"] ?? "FisioMarca",
            EnableSsl = !bool.TryParse(configuration["Smtp:EnableSsl"], out var enableSsl) || enableSsl
        };

        services.AddSingleton(smtpOptions);
        services.AddScoped<IEmailSender, SmtpEmailSender>();
    }
}
