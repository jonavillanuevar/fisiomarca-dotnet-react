using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración del dashboard de administración:
/// HTTP real -> AdminController -> DashboardService -> EF Core -> SQL Server 2025.
/// </summary>
[Collection(ApiCollection.Name)]
public class DashboardEndpointsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };
    private readonly ApiFixture _fixture;

    public DashboardEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Dashboard_RequiresAdminRole()
    {
        using var anonymous = CreateClient();
        var withoutToken = await anonymous.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.Unauthorized, withoutToken.StatusCode);

        using var client = CreateClient();
        var customer = await RegisterAsync(client, "Cliente Dashboard");
        var forbidden = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/dashboard",
            accessToken: customer.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        using var adminClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var ok = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/dashboard",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var dashboard = await ok.Content.ReadFromJsonAsync<DashboardDto>(JsonOptions);
        Assert.NotNull(dashboard);
        Assert.True(dashboard.Summary.TotalAppointments >= 0);
    }

    [Fact]
    public async Task Dashboard_ComputesRevenue_CancellationRate_DaysTopServicesAndCalendar()
    {
        using var client = CreateClient();
        using var adminClient = CreateClient();
        var customer = await RegisterAsync(client, "Cliente Indicadores");
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var services = await GetServicesAsync(client);
        var serviceA = services[0];
        var serviceB = services[1];

        await InsertAppointmentAsync(customer.Auth.User.Id, serviceA, 65m, AppointmentStatus.Atendida, Utc(2031, 3, 3, 13, 0));
        await InsertAppointmentAsync(customer.Auth.User.Id, serviceB, 100m, AppointmentStatus.Atendida, Utc(2031, 3, 3, 14, 0));
        await InsertAppointmentAsync(customer.Auth.User.Id, serviceA, 50m, AppointmentStatus.Cancelada, Utc(2031, 3, 4, 13, 0));
        await InsertAppointmentAsync(customer.Auth.User.Id, serviceA, 70m, AppointmentStatus.Programada, Utc(2031, 3, 4, 14, 0));
        // Cita en otro mes para comprobar que el calendario es independiente del rango.
        await InsertAppointmentAsync(customer.Auth.User.Id, serviceB, 80m, AppointmentStatus.Atendida, Utc(2031, 4, 10, 13, 0));

        var response = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/dashboard?from=2031-03-03&to=2031-03-04&month=2031-04",
            accessToken: admin.Auth.AccessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Dashboard failed: {(int)response.StatusCode} {body}");
        var dashboard = Assert.IsType<DashboardDto>(JsonSerializer.Deserialize<DashboardDto>(body, JsonOptions));

        Assert.Equal("2031-03-03", dashboard.From);
        Assert.Equal("2031-03-04", dashboard.To);
        Assert.Equal("2031-04", dashboard.CalendarMonth);
        Assert.Equal(4, dashboard.Summary.TotalAppointments);
        Assert.Equal(1, dashboard.Summary.Scheduled);
        Assert.Equal(2, dashboard.Summary.Attended);
        Assert.Equal(1, dashboard.Summary.Cancelled);
        Assert.Equal(25m, dashboard.Summary.CancellationRate);
        // Ingresos = 65 + 100; la cancelada (50) y la programada (70) no suman.
        Assert.Equal(165m, dashboard.Summary.Revenue);

        Assert.Collection(
            dashboard.BookingsByDay,
            day =>
            {
                Assert.Equal("2031-03-03", day.Date);
                Assert.Equal(2, day.Total);
                Assert.Equal(2, day.Attended);
            },
            day =>
            {
                Assert.Equal("2031-03-04", day.Date);
                Assert.Equal(2, day.Total);
                Assert.Equal(1, day.Scheduled);
                Assert.Equal(1, day.Cancelled);
            });

        Assert.Equal(2, dashboard.TopServices.Count);
        Assert.Equal(serviceA.Name, dashboard.TopServices[0].ServiceName);
        Assert.Equal(3, dashboard.TopServices[0].Total);
        Assert.Equal(65m, dashboard.TopServices[0].Revenue);
        Assert.Equal(serviceB.Name, dashboard.TopServices[1].ServiceName);
        Assert.Equal(100m, dashboard.TopServices[1].Revenue);

        var calendarDay = Assert.Single(dashboard.Calendar);
        Assert.Equal("2031-04-10", calendarDay.Date);
        Assert.Equal(1, calendarDay.Attended);
    }

    [Fact]
    public async Task Dashboard_ZeroAppointmentsRange_HasZeroRateAndRevenue()
    {
        using var adminClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");

        var response = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/dashboard?from=2032-01-05&to=2032-01-06&month=2032-01",
            accessToken: admin.Auth.AccessToken));
        var dashboard = await response.Content.ReadFromJsonAsync<DashboardDto>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(dashboard);
        Assert.Equal(0, dashboard.Summary.TotalAppointments);
        Assert.Equal(0m, dashboard.Summary.CancellationRate);
        Assert.Equal(0m, dashboard.Summary.Revenue);
        Assert.Empty(dashboard.BookingsByDay);
    }

    [Fact]
    public async Task Dashboard_UpcomingNext24Hours_IncludesClientNameAndPhone()
    {
        using var client = CreateClient();
        using var adminClient = CreateClient();
        var customer = await RegisterAsync(client, "Paciente Cercano", phone: "987111222");
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var service = (await GetServicesAsync(client))[0];
        var startUtc = DateTime.UtcNow.AddHours(2);
        var appointmentId = await InsertAppointmentAsync(
            customer.Auth.User.Id,
            service,
            service.Price,
            AppointmentStatus.Programada,
            startUtc);

        var response = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/dashboard",
            accessToken: admin.Auth.AccessToken));
        var dashboard = await response.Content.ReadFromJsonAsync<DashboardDto>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(dashboard);
        var upcoming = Assert.Single(dashboard.UpcomingNext24Hours, item => item.Id == appointmentId);
        Assert.Equal("Paciente Cercano", upcoming.ClientName);
        Assert.Equal("987111222", upcoming.ClientPhone);
        Assert.Equal("Programada", upcoming.Status);
        Assert.Equal(service.Name, upcoming.ServiceName);
        Assert.Equal(DateTimeKind.Utc, upcoming.StartUtc.Kind);
    }

    [Fact]
    public async Task Dashboard_RejectsInvalidRanges()
    {
        using var adminClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");

        foreach (var query in new[]
                 {
                     "from=2031-03-05&to=2031-03-03",
                     "from=2031-03-03",
                     "from=2031-03-03&to=2031-03-04&month=2031-13",
                     "from=2030-01-01&to=2031-12-31"
                 })
        {
            var response = await adminClient.SendAsync(Request(
                HttpMethod.Get,
                $"/api/admin/dashboard?{query}",
                accessToken: admin.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }

    private HttpClient CreateClient()
    {
        return _fixture.Factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private static DateTime Utc(int year, int month, int day, int hour, int minute) =>
        new(year, month, day, hour, minute, 0, DateTimeKind.Utc);

    private async Task<int> InsertAppointmentAsync(
        string userId,
        ServiceCatalogItem service,
        decimal price,
        AppointmentStatus status,
        DateTime startUtc)
    {
        using var scope = _fixture.Factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
        var appointment = new Appointment
        {
            UserId = userId,
            ServiceId = service.Id,
            ServiceName = service.Name,
            ServicePrice = price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(BookingRules.AppointmentDurationMinutes),
            Status = status,
            CreatedAtUtc = DateTime.UtcNow
        };
        dbContext.Appointments.Add(appointment);
        await dbContext.SaveChangesAsync();
        return appointment.Id;
    }

    private static async Task<IReadOnlyList<ServiceCatalogItem>> GetServicesAsync(HttpClient client)
    {
        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services", JsonOptions);
        return Assert.IsAssignableFrom<IReadOnlyList<ServiceCatalogItem>>(services);
    }

    private static async Task<RegisteredSession> RegisterAsync(HttpClient client, string fullName, string phone = "999888777")
    {
        var email = $"dash-{Guid.NewGuid():N}@example.com";
        const string password = "Password1";
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName,
                email,
                phone,
                password,
                confirmPassword = password
            }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var auth = Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));
        return new RegisteredSession(auth);
    }

    private static async Task<RegisteredSession> LoginAsync(HttpClient client, string email, string password)
    {
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email, password }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));
        return new RegisteredSession(auth);
    }

    private static HttpRequestMessage Request(
        HttpMethod method,
        string url,
        object? body = null,
        string? accessToken = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        if (!string.IsNullOrEmpty(accessToken))
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        }

        return request;
    }

    private sealed record RegisteredSession(AuthResponse Auth);
}
