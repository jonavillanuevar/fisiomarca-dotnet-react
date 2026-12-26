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
/// Tests de integración de la Slice 3: HTTP real -> AppointmentsController -> AppointmentService
/// -> EF Core -> SQL Server 2025 (contenedor de pruebas).
/// </summary>
[Collection(ApiCollection.Name)]
public class AppointmentEndpointsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };
    private readonly ApiFixture _fixture;

    public AppointmentEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Availability_ReturnsSlots_AndClosedReasons()
    {
        using var client = CreateClient();
        var services = await GetServicesAsync(client);
        var cervicalgia = ServiceId(services, "Cervicalgia");
        var descarga = ServiceId(services, "Descarga muscular");

        var monday = await GetAvailabilityAsync(client, "2027-01-11", [cervicalgia, descarga]);
        Assert.True(monday.IsOpen);
        Assert.Equal(18, monday.Slots.Count);
        Assert.Equal(2, monday.ServiceCount);
        Assert.Equal(90, monday.TotalDurationMinutes);
        Assert.Equal("available", Slot(monday, "07:00").State);
        Assert.Equal("outside", Slot(monday, "11:00").State);
        Assert.DoesNotContain(monday.Slots, slot => slot.StartTime is "11:30" or "18:30" or "12:00" or "13:30");

        var saturday = await GetAvailabilityAsync(client, "2027-01-09", [cervicalgia]);
        Assert.False(saturday.IsOpen);
        Assert.Equal("weekend", saturday.ClosedReason);
        Assert.Empty(saturday.Slots);

        var holiday = await GetAvailabilityAsync(client, "2027-03-25", [cervicalgia]);
        Assert.False(holiday.IsOpen);
        Assert.Equal("holiday", holiday.ClosedReason);
        Assert.Contains("Jueves Santo", holiday.ClosedMessage);

        var past = await GetAvailabilityAsync(client, "2026-12-01", [cervicalgia]);
        Assert.False(past.IsOpen);
        Assert.Equal("past_date", past.ClosedReason);
    }

    [Fact]
    public async Task CreateBooking_SingleService_CreatesProgramadaAndBlocksSlot()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var services = await GetServicesAsync(client);
        var cervicalgia = ServiceId(services, "Cervicalgia");
        var price = services.Single(service => service.Name == "Cervicalgia").Price;

        var before = await GetAvailabilityAsync(client, "2027-01-12", [cervicalgia]);
        Assert.Equal("available", Slot(before, "07:00").State);

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = new[] { cervicalgia }, date = "2027-01-12", startTime = "07:00", notes = "Primera sesión" },
            session.Auth.AccessToken));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var booking = await response.Content.ReadFromJsonAsync<BookingResultDto>(JsonOptions);
        Assert.NotNull(booking);
        var appointment = Assert.Single(booking.Appointments);
        Assert.Equal("Programada", appointment.Status);
        Assert.Equal("Cervicalgia", appointment.ServiceName);
        Assert.Equal(price, appointment.ServicePrice);
        Assert.Equal(new DateTime(2027, 1, 12, 12, 0, 0, DateTimeKind.Utc), appointment.StartUtc);
        Assert.Equal(new DateTime(2027, 1, 12, 12, 45, 0, DateTimeKind.Utc), appointment.EndUtc);
        Assert.Equal("Primera sesión", appointment.Notes);
        Assert.True(appointment.CanCancel);
        Assert.True(appointment.CanReschedule);

        var after = await GetAvailabilityAsync(client, "2027-01-12", [cervicalgia]);
        Assert.Equal("occupied", Slot(after, "07:00").State);
        Assert.Equal("occupied", Slot(after, "07:30").State);
        Assert.Equal("available", Slot(after, "08:00").State);

        var mine = await GetMyAppointmentsAsync(client, session.Auth.AccessToken);
        var listed = Assert.Single(mine, item => item.Id == appointment.Id);
        Assert.Equal("Programada", listed.Status);
        // Leída desde SQL Server debe seguir siendo UTC para que el frontend la convierta a hora de Lima.
        Assert.Equal(DateTimeKind.Utc, listed.StartUtc.Kind);
        Assert.Equal(new DateTime(2027, 1, 12, 12, 0, 0, DateTimeKind.Utc), listed.StartUtc);
    }

    [Fact]
    public async Task CreateBooking_MultipleServices_CreatesConsecutiveAppointments_AndRejectsWhenConflictOrNoSpace()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var services = await GetServicesAsync(client);
        int[] ids =
        [
            ServiceId(services, "Cervicalgia"),
            ServiceId(services, "Descarga muscular"),
            ServiceId(services, "Lumbalgia")
        ];

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = ids, date = "2027-01-13", startTime = "07:00" },
            session.Auth.AccessToken));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var booking = await response.Content.ReadFromJsonAsync<BookingResultDto>(JsonOptions);
        Assert.NotNull(booking);
        Assert.Equal(3, booking.Appointments.Count);
        Assert.Equal(135, booking.TotalDurationMinutes);
        Assert.Equal(booking.Appointments.Sum(item => item.ServicePrice), booking.TotalPrice);
        Assert.Equal(
            [
                new DateTime(2027, 1, 13, 12, 0, 0, DateTimeKind.Utc),
                new DateTime(2027, 1, 13, 12, 45, 0, DateTimeKind.Utc),
                new DateTime(2027, 1, 13, 13, 30, 0, DateTimeKind.Utc)
            ],
            booking.Appointments.Select(item => item.StartUtc));
        Assert.All(booking.Appointments, item => Assert.Equal(45, (item.EndUtc - item.StartUtc).TotalMinutes));
        Assert.All(booking.Appointments, item => Assert.Equal("Programada", item.Status));

        // Misma franja ocupada -> 409 y no se crea nada nuevo.
        var conflict = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = new[] { ids[0] }, date = "2027-01-13", startTime = "07:00" },
            session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Conflict, conflict.StatusCode);

        // 2 servicios a las 11:00 no caben antes del receso -> 409 y no se crea nada.
        var noSpace = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = new[] { ids[0], ids[1] }, date = "2027-01-13", startTime = "11:00" },
            session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Conflict, noSpace.StatusCode);

        var mine = await GetMyAppointmentsAsync(client, session.Auth.AccessToken);
        Assert.Equal(3, mine.Count(item => item.StartUtc.Date == new DateTime(2027, 1, 13)));
    }

    [Fact]
    public async Task CreateBooking_WithMoreThanThreeServices_FailsValidationAndCreatesNothing()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var services = await GetServicesAsync(client);
        int[] ids =
        [
            ServiceId(services, "Cervicalgia"),
            ServiceId(services, "Descarga muscular"),
            ServiceId(services, "Lumbalgia"),
            ServiceId(services, "Masaje relajante")
        ];

        var availability = await client.GetAsync(
            $"/api/appointments/availability?date=2027-01-19&serviceIds={string.Join(',', ids)}");
        Assert.Equal(HttpStatusCode.BadRequest, availability.StatusCode);

        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = ids, date = "2027-01-19", startTime = "07:00" },
            session.Auth.AccessToken));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("3", body);

        var mine = await GetMyAppointmentsAsync(client, session.Auth.AccessToken);
        Assert.Empty(mine);
    }

    [Fact]
    public async Task CreateBooking_OnWeekendHolidayOrPast_FailsValidation()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var serviceId = ServiceId(await GetServicesAsync(client), "Cervicalgia");

        foreach (var (date, startTime) in new[]
                 {
                     ("2027-01-09", "07:00"), // sábado
                     ("2027-03-25", "07:00"), // Jueves Santo
                     ("2026-12-01", "07:00")  // fecha pasada
                 })
        {
            var response = await client.SendAsync(Request(
                HttpMethod.Post,
                "/api/appointments",
                new { serviceIds = new[] { serviceId }, date, startTime },
                session.Auth.AccessToken));

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }

    [Fact]
    public async Task ConcurrentBookings_ForSameSlot_OnlyOneSucceeds()
    {
        using var clientA = CreateClient();
        using var clientB = CreateClient();
        var sessionA = await RegisterAsync(clientA);
        var sessionB = await RegisterAsync(clientB);
        var serviceId = ServiceId(await GetServicesAsync(clientA), "Masaje relajante");

        var requestA = clientA.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = new[] { serviceId }, date = "2027-02-08", startTime = "07:00" },
            sessionA.Auth.AccessToken));
        var requestB = clientB.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds = new[] { serviceId }, date = "2027-02-08", startTime = "07:00" },
            sessionB.Auth.AccessToken));

        var responses = await Task.WhenAll(requestA, requestB);
        var statuses = responses.Select(response => response.StatusCode).OrderBy(code => code).ToArray();

        Assert.Equal([HttpStatusCode.Created, HttpStatusCode.Conflict], statuses);

        var availability = await GetAvailabilityAsync(clientA, "2027-02-08", [serviceId]);
        Assert.Equal("occupied", Slot(availability, "07:00").State);
        Assert.Equal("available", Slot(availability, "08:00").State);

        using var scope = _fixture.Factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
        var start = new DateTime(2027, 2, 8, 12, 0, 0, DateTimeKind.Utc);
        var count = await dbContext.Appointments.CountAsync(appointment =>
            appointment.StartUtc == start && appointment.Status != AppointmentStatus.Cancelada);
        Assert.Equal(1, count);
    }

    [Fact]
    public async Task Cancel_WithMoreThan24Hours_CancelsFreesSlot_AndFinalStateRejectsFurtherChanges()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var serviceId = ServiceId(await GetServicesAsync(client), "Lumbalgia");
        var created = await CreateBookingAsync(client, session.Auth.AccessToken, [serviceId], "2027-01-14", "09:00");
        var appointmentId = created.Appointments[0].Id;

        var cancel = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{appointmentId}/cancel",
            accessToken: session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);
        var cancelled = await cancel.Content.ReadFromJsonAsync<AppointmentDto>(JsonOptions);
        Assert.Equal("Cancelada", cancelled!.Status);

        var availability = await GetAvailabilityAsync(client, "2027-01-14", [serviceId]);
        Assert.Equal("available", Slot(availability, "09:00").State);

        var secondCancel = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{appointmentId}/cancel",
            accessToken: session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Conflict, secondCancel.StatusCode);

        var reschedule = await client.SendAsync(Request(
            HttpMethod.Put,
            $"/api/appointments/{appointmentId}/reschedule",
            new { date = "2027-01-15", startTime = "09:00" },
            session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Conflict, reschedule.StatusCode);
    }

    [Fact]
    public async Task Reschedule_UpdatesTimeAndPrice_AndRejectsOccupiedTarget()
    {
        using var client = CreateClient();
        var otherClient = CreateClient();
        var session = await RegisterAsync(client);
        var otherSession = await RegisterAsync(otherClient);
        var services = await GetServicesAsync(client);
        var serviceId = ServiceId(services, "Cervicalgia");
        var originalPrice = services.Single(service => service.Name == "Cervicalgia").Price;

        var created = await CreateBookingAsync(client, session.Auth.AccessToken, [serviceId], "2027-01-15", "07:00");
        var appointmentId = created.Appointments[0].Id;

        // Cambia el precio vigente del servicio para comprobar que al reprogramar se actualiza.
        decimal updatedPrice;
        using (var scope = _fixture.Factory.Services.CreateScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
            var service = await dbContext.Services.SingleAsync(item => item.Id == serviceId);
            updatedPrice = originalPrice + 5m;
            service.Price = updatedPrice;
            await dbContext.SaveChangesAsync();
        }

        try
        {
            var reschedule = await client.SendAsync(Request(
                HttpMethod.Put,
                $"/api/appointments/{appointmentId}/reschedule",
                new { date = "2027-01-15", startTime = "09:00" },
                session.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.OK, reschedule.StatusCode);
            var moved = await reschedule.Content.ReadFromJsonAsync<AppointmentDto>(JsonOptions);
            Assert.NotNull(moved);
            Assert.Equal("Programada", moved.Status);
            Assert.Equal(updatedPrice, moved.ServicePrice);
            Assert.Equal(new DateTime(2027, 1, 15, 14, 0, 0, DateTimeKind.Utc), moved.StartUtc);

            // Otra persona reserva las 10:00; reprogramar a esa hora debe fallar con 409.
            await CreateBookingAsync(otherClient, otherSession.Auth.AccessToken, [serviceId], "2027-01-15", "10:00");
            var conflict = await client.SendAsync(Request(
                HttpMethod.Put,
                $"/api/appointments/{appointmentId}/reschedule",
                new { date = "2027-01-15", startTime = "10:00" },
                session.Auth.AccessToken));
            Assert.Equal(HttpStatusCode.Conflict, conflict.StatusCode);

            var mine = await GetMyAppointmentsAsync(client, session.Auth.AccessToken);
            var current = mine.Single(item => item.Id == appointmentId);
            Assert.Equal(new DateTime(2027, 1, 15, 14, 0, 0, DateTimeKind.Utc), current.StartUtc);
            Assert.Equal(updatedPrice, current.ServicePrice);
        }
        finally
        {
            using var scope = _fixture.Factory.Services.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
            var service = await dbContext.Services.SingleAsync(item => item.Id == serviceId);
            service.Price = originalPrice;
            await dbContext.SaveChangesAsync();
        }
    }

    [Fact]
    public async Task Cancel_ForeignAppointment_ReturnsNotFound()
    {
        using var ownerClient = CreateClient();
        using var intruderClient = CreateClient();
        var owner = await RegisterAsync(ownerClient);
        var intruder = await RegisterAsync(intruderClient);
        var serviceId = ServiceId(await GetServicesAsync(ownerClient), "Ventosas terapéuticas");

        var created = await CreateBookingAsync(ownerClient, owner.Auth.AccessToken, [serviceId], "2027-01-15", "14:00");
        var appointmentId = created.Appointments[0].Id;

        var cancel = await intruderClient.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{appointmentId}/cancel",
            accessToken: intruder.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, cancel.StatusCode);

        var reschedule = await intruderClient.SendAsync(Request(
            HttpMethod.Put,
            $"/api/appointments/{appointmentId}/reschedule",
            new { date = "2027-01-15", startTime = "15:00" },
            intruder.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, reschedule.StatusCode);

        var mine = await GetMyAppointmentsAsync(ownerClient, owner.Auth.AccessToken);
        Assert.Contains(mine, item => item.Id == appointmentId && item.Status == "Programada");
    }

    [Fact]
    public async Task NearTermAppointment_ClientCannotCancelOrReschedule_ButAdminCanCancel()
    {
        using var client = CreateClient();
        using var adminClient = CreateClient();
        var session = await RegisterAsync(client);
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var serviceId = ServiceId(await GetServicesAsync(client), "Vendaje neuromuscular");

        var nearTermId = await InsertAppointmentAsync(session.Auth.User.Id, serviceId, DateTime.UtcNow.AddHours(10), "Cercana");
        var pastId = await InsertAppointmentAsync(session.Auth.User.Id, serviceId, DateTime.UtcNow.AddHours(-2), "Pasada");
        var futureId = await InsertAppointmentAsync(session.Auth.User.Id, serviceId, DateTime.UtcNow.AddHours(3), "Futura");

        var clientCancel = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{nearTermId}/cancel",
            accessToken: session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.BadRequest, clientCancel.StatusCode);

        var clientReschedule = await client.SendAsync(Request(
            HttpMethod.Put,
            $"/api/appointments/{nearTermId}/reschedule",
            new { date = "2027-01-15", startTime = "16:00" },
            session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.BadRequest, clientReschedule.StatusCode);

        var adminCancel = await adminClient.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{nearTermId}/cancel",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, adminCancel.StatusCode);

        var attendBeforeStart = await adminClient.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{futureId}/attend",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.BadRequest, attendBeforeStart.StatusCode);

        var attendPast = await adminClient.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{pastId}/attend",
            accessToken: admin.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.OK, attendPast.StatusCode);
        var attended = await attendPast.Content.ReadFromJsonAsync<AppointmentDto>(JsonOptions);
        Assert.Equal("Atendida", attended!.Status);

        var clientAttend = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{pastId}/attend",
            accessToken: session.Auth.AccessToken));
        Assert.Equal(HttpStatusCode.Forbidden, clientAttend.StatusCode);
    }

    private HttpClient CreateClient()
    {
        return _fixture.Factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private async Task<int> InsertAppointmentAsync(string userId, int serviceId, DateTime startUtc, string notes)
    {
        using var scope = _fixture.Factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
        var service = await dbContext.Services.AsNoTracking().SingleAsync(item => item.Id == serviceId);
        var appointment = new Appointment
        {
            UserId = userId,
            ServiceId = serviceId,
            ServiceName = service.Name,
            ServicePrice = service.Price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(BookingRules.AppointmentDurationMinutes),
            Status = AppointmentStatus.Programada,
            Notes = notes,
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

    private static int ServiceId(IReadOnlyList<ServiceCatalogItem> services, string name) =>
        services.Single(service => service.Name == name).Id;

    private static async Task<AvailabilityDto> GetAvailabilityAsync(HttpClient client, string date, int[] serviceIds)
    {
        var response = await client.GetAsync($"/api/appointments/availability?date={date}&serviceIds={string.Join(',', serviceIds)}");
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Availability failed: {(int)response.StatusCode} {body}");
        return Assert.IsType<AvailabilityDto>(JsonSerializer.Deserialize<AvailabilityDto>(body, JsonOptions));
    }

    private static AvailabilitySlotDto Slot(AvailabilityDto availability, string startTime) =>
        availability.Slots.Single(slot => slot.StartTime == startTime);

    private static async Task<BookingResultDto> CreateBookingAsync(
        HttpClient client,
        string accessToken,
        int[] serviceIds,
        string date,
        string startTime)
    {
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/appointments",
            new { serviceIds, date, startTime },
            accessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.Created, $"Create failed: {(int)response.StatusCode} {body}");
        return Assert.IsType<BookingResultDto>(JsonSerializer.Deserialize<BookingResultDto>(body, JsonOptions));
    }

    private static async Task<IReadOnlyList<AppointmentDto>> GetMyAppointmentsAsync(HttpClient client, string accessToken)
    {
        var response = await client.SendAsync(Request(HttpMethod.Get, "/api/appointments", accessToken: accessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"List failed: {(int)response.StatusCode} {body}");
        return Assert.IsAssignableFrom<IReadOnlyList<AppointmentDto>>(
            JsonSerializer.Deserialize<List<AppointmentDto>>(body, JsonOptions));
    }

    private static async Task<RegisteredSession> RegisterAsync(HttpClient client)
    {
        var email = $"appt-{Guid.NewGuid():N}@example.com";
        const string password = "Password1";
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "Cliente Reservas",
                email,
                phone = "999888777",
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
