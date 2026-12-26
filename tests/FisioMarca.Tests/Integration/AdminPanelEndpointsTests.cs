using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ClosedXML.Excel;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración del panel: gestión de servicios, listado de reservas y exportaciones.
/// HTTP real -> AdminController -> Application -> EF Core / ClosedXML / QuestPDF.
/// </summary>
[Collection(ApiCollection.Name)]
public class AdminPanelEndpointsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };
    private readonly ApiFixture _fixture;

    public AdminPanelEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Services_Crud_UpdatesPublicCatalog_AndDeactivationHidesService()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var customer = await RegisterAsync(customerClient, "Cliente Sin Permisos");
        var categories = await GetAsync<List<AdminCategoryItem>>(adminClient, admin.Auth.AccessToken, "/api/admin/categories");
        var category = Assert.Single(categories, item => item.Name == "Masajes y Técnicas Manuales");

        var createResponse = await adminClient.SendAsync(Request(
            HttpMethod.Post,
            "/api/admin/services",
            new
            {
                name = "Servicio Panel QA",
                description = "Servicio creado desde el panel",
                price = 88.5m,
                categoryId = category.Id,
                imageUrl = "/images/services/ventosas.webp",
                isActive = true
            },
            admin.Auth.AccessToken));
        var createBody = await createResponse.Content.ReadAsStringAsync();
        Assert.True(createResponse.StatusCode == HttpStatusCode.Created, $"Create failed: {(int)createResponse.StatusCode} {createBody}");
        var created = Assert.IsType<AdminServiceItem>(JsonSerializer.Deserialize<AdminServiceItem>(createBody, JsonOptions));
        Assert.True(created.IsActive);
        Assert.Equal("Masajes y Técnicas Manuales", created.CategoryName);
        Assert.Equal(88.5m, created.Price);

        var publicAfterCreate = await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services");
        Assert.Contains(publicAfterCreate, item => item.Id == created.Id && item.Price == 88.5m);

        // Desactivar y cambiar precio: desaparece del catálogo público pero sigue en el panel.
        var deactivateResponse = await adminClient.SendAsync(Request(
            HttpMethod.Put,
            $"/api/admin/services/{created.Id}",
            new
            {
                name = "Servicio Panel QA",
                description = "Servicio actualizado",
                price = 99m,
                categoryId = category.Id,
                imageUrl = "/images/services/ventosas.webp",
                isActive = false
            },
            admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, deactivateResponse.StatusCode);
        var updated = await deactivateResponse.Content.ReadFromJsonAsync<AdminServiceItem>(JsonOptions);
        Assert.NotNull(updated);
        Assert.False(updated.IsActive);
        Assert.Equal(99m, updated.Price);

        var publicAfterDeactivate = await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services");
        Assert.DoesNotContain(publicAfterDeactivate, item => item.Id == created.Id);
        var panelServices = await GetAsync<List<AdminServiceItem>>(adminClient, admin.Auth.AccessToken, "/api/admin/services");
        Assert.Contains(panelServices, item => item.Id == created.Id && !item.IsActive);

        // Un cliente no puede acceder a los endpoints de administración.
        var forbidden = await customerClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/services",
            accessToken: customer.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
    }

    [Fact]
    public async Task Services_InvalidData_ReturnsBadRequestAndDoesNotSave()
    {
        using var adminClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");

        var invalidRequests = new object[]
        {
            new { name = "   ", price = 50m, categoryId = (int?)null, isActive = true },
            new { name = "Precio inválido", price = 0m, categoryId = (int?)null, isActive = true },
            new { name = "Categoría inválida", price = 50m, categoryId = (int?)999999, isActive = true }
        };

        foreach (var payload in invalidRequests)
        {
            var response = await adminClient.SendAsync(Request(
                HttpMethod.Post,
                "/api/admin/services",
                payload,
                admin.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var missing = await adminClient.SendAsync(Request(
            HttpMethod.Put,
            "/api/admin/services/999999",
            new { name = "No existe", price = 50m, isActive = true },
            admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);

        var panelServices = await GetAsync<List<AdminServiceItem>>(adminClient, admin.Auth.AccessToken, "/api/admin/services");
        Assert.DoesNotContain(panelServices, item => item.Name is "Precio inválido" or "Categoría inválida");
    }

    [Fact]
    public async Task Appointments_AdminList_FiltersByRangeStatusSearchAndService()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var customer = await RegisterAsync(customerClient, "Cliente Panel QA", phone: "987000111");
        var services = await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services");
        var serviceA = services[0];
        var serviceB = services[1];

        var scheduledId = await InsertAppointmentAsync(customer.Auth.User.Id, serviceA, 65m, AppointmentStatus.Programada, Utc(2033, 6, 7, 13, 0));
        await InsertAppointmentAsync(customer.Auth.User.Id, serviceB, 90m, AppointmentStatus.Programada, Utc(2033, 6, 8, 14, 0));
        var cancelledId = await InsertAppointmentAsync(customer.Auth.User.Id, serviceA, 65m, AppointmentStatus.Cancelada, Utc(2033, 6, 9, 15, 0));

        var list = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            "/api/admin/appointments?from=2033-06-01&to=2033-06-30&search=panel%20qa");
        Assert.Equal("2033-06-01", list.From);
        Assert.Equal(3, list.Appointments.Count);
        var scheduled = Assert.Single(list.Appointments, item => item.Id == scheduledId);
        Assert.Equal("Cliente Panel QA", scheduled.ClientName);
        Assert.Equal("987000111", scheduled.ClientPhone);
        Assert.True(scheduled.CanCancel);
        Assert.True(scheduled.CanReschedule);
        Assert.False(scheduled.CanAttend); // aún no empieza

        var cancelledOnly = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            "/api/admin/appointments?from=2033-06-01&to=2033-06-30&status=Cancelada");
        var cancelled = Assert.Single(cancelledOnly.Appointments, item => item.Id == cancelledId);
        Assert.False(cancelled.CanCancel);
        Assert.False(cancelled.CanAttend);

        var filtered = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/appointments?from=2033-06-01&to=2033-06-30&serviceId={serviceB.Id}&status=Programada");
        Assert.Single(filtered.Appointments, item => item.ServiceId == serviceB.Id);

        var empty = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            "/api/admin/appointments?from=2033-06-01&to=2033-06-30&search=inexistente-xyz");
        Assert.Empty(empty.Appointments);

        var forbidden = await customerClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/appointments",
            accessToken: customer.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        var invalid = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/appointments?from=2033-06-10&to=2033-06-01",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    }

    [Fact]
    public async Task Appointments_Export_ReturnsFilteredPdfAndExcel()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var customer = await RegisterAsync(customerClient, "Cliente Export QA", phone: "987000222");
        var service = (await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services"))[0];

        await InsertAppointmentAsync(customer.Auth.User.Id, service, 65m, AppointmentStatus.Programada, Utc(2033, 7, 4, 13, 0));
        await InsertAppointmentAsync(customer.Auth.User.Id, service, 65m, AppointmentStatus.Cancelada, Utc(2033, 7, 5, 13, 0));

        var query = "from=2033-07-01&to=2033-07-31&status=Programada&search=export%20qa";

        var pdfResponse = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            $"/api/admin/appointments/export?format=pdf&{query}",
            accessToken: admin.Auth.AccessToken));
        var pdfFailureBody = pdfResponse.StatusCode == HttpStatusCode.OK
            ? string.Empty
            : await pdfResponse.Content.ReadAsStringAsync();
        Assert.True(
            pdfResponse.StatusCode == HttpStatusCode.OK,
            $"PDF export failed: {(int)pdfResponse.StatusCode} {pdfFailureBody}");
        Assert.Equal("application/pdf", pdfResponse.Content.Headers.ContentType?.MediaType);
        Assert.Contains(".pdf", pdfResponse.Content.Headers.ContentDisposition?.FileNameStar ?? pdfResponse.Content.Headers.ContentDisposition?.FileName ?? string.Empty);
        var pdfBytes = await pdfResponse.Content.ReadAsByteArrayAsync();
        Assert.True(pdfBytes.Length > 1000);
        Assert.Equal("%PDF", Encoding.ASCII.GetString(pdfBytes, 0, 4));

        var xlsxResponse = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            $"/api/admin/appointments/export?format=xlsx&{query}",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, xlsxResponse.StatusCode);
        Assert.Equal(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            xlsxResponse.Content.Headers.ContentType?.MediaType);
        var xlsxBytes = await xlsxResponse.Content.ReadAsByteArrayAsync();
        Assert.Equal("PK", Encoding.ASCII.GetString(xlsxBytes, 0, 2));

        using var stream = new MemoryStream(xlsxBytes);
        using var workbook = new XLWorkbook(stream);
        var sheet = workbook.Worksheet("Reservas");
        var values = sheet.CellsUsed().Select(cell => cell.GetString()).ToList();
        Assert.Contains(values, value => value.Contains("Cliente Export QA"));
        Assert.Contains(values, value => value == "Programada");
        // El filtro de estado excluye la cita cancelada.
        Assert.DoesNotContain(values, value => value == "Cancelada");
        Assert.Contains(values, value => value.Contains("2033-07-01") && value.Contains("2033-07-31"));

        var badFormat = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/appointments/export?format=docx&from=2033-07-01&to=2033-07-31",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.BadRequest, badFormat.StatusCode);
    }

    [Fact]
    public async Task Clients_AdminList_ReturnsMetricsAndSearch_AndRejectsCustomers()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var customer = await RegisterAsync(customerClient, "Cliente Clientes QA", phone: "987000333");
        var service = (await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services"))[0];

        await InsertAppointmentAsync(customer.Auth.User.Id, service, 65m, AppointmentStatus.Atendida, DateTime.UtcNow.AddDays(-20));
        await InsertAppointmentAsync(customer.Auth.User.Id, service, 65m, AppointmentStatus.Programada, DateTime.UtcNow.AddDays(10));
        await InsertAppointmentAsync(customer.Auth.User.Id, service, 65m, AppointmentStatus.Cancelada, DateTime.UtcNow.AddDays(-10));

        var response = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/clients?search=clientes%20qa",
            accessToken: admin.Auth.AccessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Clients failed: {(int)response.StatusCode} {body}");
        var clients = Assert.IsType<AdminClientListDto>(JsonSerializer.Deserialize<AdminClientListDto>(body, JsonOptions));
        var item = Assert.Single(clients.Clients);
        Assert.Equal(1, clients.TotalItems);
        Assert.Equal(1, clients.TotalPages);
        Assert.Equal(1, clients.Page);
        Assert.Equal("Cliente Clientes QA", item.FullName);
        Assert.Equal("987000333", item.Phone);
        Assert.Equal(3, item.TotalAppointments);
        Assert.Equal(1, item.Attended);
        Assert.Equal(1, item.Scheduled);
        Assert.Equal(1, item.Cancelled);
        Assert.Equal(65m, item.Revenue);
        Assert.NotNull(item.NextAppointmentUtc);
        Assert.NotNull(item.LastAppointmentUtc);
        Assert.Equal(DateTimeKind.Utc, item.NextAppointmentUtc!.Value.Kind);

        var forbidden = await customerClient.SendAsync(Request(
            HttpMethod.Get,
            "/api/admin/clients",
            accessToken: customer.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
    }

    [Fact]
    public async Task Appointments_AdminList_Paginates_AndExportIncludesAllFilteredPages()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var customer = await RegisterAsync(customerClient, "Cliente Pagina Citas QA");
        var service = (await GetAsync<List<ServiceCatalogItem>>(customerClient, null, "/api/services"))[0];

        for (var day = 1; day <= 12; day++)
        {
            await InsertAppointmentAsync(
                customer.Auth.User.Id,
                service,
                65m,
                AppointmentStatus.Programada,
                Utc(2033, 8, day, 13, 0));
        }

        var baseQuery = "from=2033-08-01&to=2033-08-31&search=pagina%20citas%20qa";
        var page1 = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/appointments?{baseQuery}&page=1&pageSize=5");
        Assert.Equal(5, page1.Appointments.Count);
        Assert.Equal(12, page1.TotalItems);
        Assert.Equal(3, page1.TotalPages);
        Assert.Equal(1, page1.Page);
        Assert.Equal(5, page1.PageSize);

        var page3 = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/appointments?{baseQuery}&page=3&pageSize=5");
        Assert.Equal(2, page3.Appointments.Count);
        Assert.Equal(3, page3.Page);

        // Página fuera de rango: el backend la ajusta a la última disponible.
        var clamped = await GetAsync<AdminAppointmentListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/appointments?{baseQuery}&page=99&pageSize=5");
        Assert.Equal(3, clamped.Page);
        Assert.Equal(2, clamped.Appointments.Count);

        foreach (var invalidQuery in new[] { "page=0", "pageSize=0", "pageSize=51" })
        {
            var invalid = await adminClient.SendAsync(Request(
                HttpMethod.Get,
                $"/api/admin/appointments?{baseQuery}&{invalidQuery}",
                accessToken: admin.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        }

        // La exportación no se pagina: incluye las 12 citas filtradas.
        var exportResponse = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            $"/api/admin/appointments/export?format=xlsx&{baseQuery}",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, exportResponse.StatusCode);
        using var stream = new MemoryStream(await exportResponse.Content.ReadAsByteArrayAsync());
        using var workbook = new XLWorkbook(stream);
        var sheet = workbook.Worksheet("Reservas");
        var exportedRows = sheet.CellsUsed().Count(cell => cell.GetString() == "Cliente Pagina Citas QA");
        Assert.Equal(12, exportedRows);
    }

    [Fact]
    public async Task Clients_AdminList_PaginatesAndClamps()
    {
        using var adminClient = CreateClient();
        using var customerClient = CreateClient();
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        for (var index = 1; index <= 3; index++)
        {
            await RegisterAsync(customerClient, $"Cliente Paginado QA {index}");
        }

        const string search = "cliente%20paginado%20qa";
        var page1 = await GetAsync<AdminClientListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/clients?search={search}&page=1&pageSize=2");
        Assert.Equal(2, page1.Clients.Count);
        Assert.Equal(3, page1.TotalItems);
        Assert.Equal(2, page1.TotalPages);
        Assert.Equal(1, page1.Page);

        var page2 = await GetAsync<AdminClientListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/clients?search={search}&page=2&pageSize=2");
        Assert.Single(page2.Clients);
        Assert.Equal(2, page2.Page);

        var clamped = await GetAsync<AdminClientListDto>(
            adminClient,
            admin.Auth.AccessToken,
            $"/api/admin/clients?search={search}&page=99&pageSize=2");
        Assert.Equal(2, clamped.Page);
        Assert.Single(clamped.Clients);

        foreach (var invalidQuery in new[] { "page=0", "pageSize=0", "pageSize=51" })
        {
            var invalid = await adminClient.SendAsync(Request(
                HttpMethod.Get,
                $"/api/admin/clients?{invalidQuery}",
                accessToken: admin.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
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

    private static async Task<T> GetAsync<T>(HttpClient client, string? accessToken, string url)
    {
        var response = await client.SendAsync(Request(HttpMethod.Get, url, accessToken: accessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"GET {url} failed: {(int)response.StatusCode} {body}");
        return Assert.IsType<T>(JsonSerializer.Deserialize<T>(body, JsonOptions));
    }

    private static async Task<RegisteredSession> RegisterAsync(HttpClient client, string fullName, string phone = "999888777")
    {
        var email = $"panel-{Guid.NewGuid():N}@example.com";
        const string password = "Password1";
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new { fullName, email, phone, password, confirmPassword = password }));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.Created, $"Register failed: {(int)response.StatusCode} {body}");
        var auth = Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));
        return new RegisteredSession(auth);
    }

    private static async Task<RegisteredSession> LoginAsync(HttpClient client, string email, string password)
    {
        var response = await client.SendAsync(Request(HttpMethod.Post, "/api/auth/login", new { email, password }));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Login failed: {(int)response.StatusCode} {body}");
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
