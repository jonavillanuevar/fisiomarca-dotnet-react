using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FisioMarca.Application.DTOs;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Identity;
using FisioMarca.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración de pagos con el proveedor Fake: reembolsos parciales/totales,
/// cancelación tardía sin devolución, webhook firmado y métrica "Cobrado" del dashboard.
/// </summary>
[Collection(ApiCollection.Name)]
public class PaymentEndpointsTests
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };
    private readonly ApiFixture _fixture;

    public PaymentEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task PaidMultiServiceBooking_ClientRefundIsPartial_AdminCancellationRefundsTheRest()
    {
        using var client = CreateClient();
        using var adminClient = CreateClient();
        var session = await RegisterAsync(client);
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var services = await GetServicesAsync(client);
        var firstService = services.Single(service => service.Name == "Cervicalgia");
        var secondService = services.Single(service => service.Name == "Descarga muscular");

        var booking = await CreateBookingAsync(
            client,
            session.AccessToken,
            [firstService.Id, secondService.Id],
            "2027-02-10",
            "07:00");
        var reference = booking.Payment!.Reference;
        var approved = await AppointmentEndpointsTests.PayAsync(client, session.AccessToken, reference);
        Assert.Equal("Aprobado", approved.Status);
        Assert.Equal(firstService.Price + secondService.Price, approved.NetPaidAmount);

        var firstId = booking.Appointments[0].Id;
        var secondId = booking.Appointments[1].Id;

        // El cliente cancela una cita con más de 24 h: solo se devuelve el precio de esa cita.
        var cancelFirst = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{firstId}/cancel",
            accessToken: session.AccessToken));
        Assert.Equal(HttpStatusCode.OK, cancelFirst.StatusCode);

        var partial = await AppointmentEndpointsTests.GetPaymentAsync(client, session.AccessToken, reference);
        Assert.Equal("ReembolsoParcial", partial.Status);
        Assert.Equal(firstService.Price, partial.RefundedAmount);
        Assert.Equal(secondService.Price, partial.NetPaidAmount);
        var refund = Assert.Single(partial.Refunds);
        Assert.Equal(firstId, refund.AppointmentId);
        Assert.Equal(firstService.Price, refund.Amount);
        Assert.Equal(PaymentRules.ClientCancellationReason, refund.Reason);
        Assert.NotNull(refund.ProviderRefundId);
        Assert.Contains(partial.Appointments, item => item.Id == secondId && item.Status == "Programada");

        // El administrador cancela la cita restante: se devuelve el saldo y la orden queda reembolsada.
        var cancelSecond = await adminClient.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{secondId}/cancel",
            accessToken: admin.AccessToken));
        Assert.Equal(HttpStatusCode.OK, cancelSecond.StatusCode);

        var full = await AppointmentEndpointsTests.GetPaymentAsync(adminClient, admin.AccessToken, reference);
        Assert.Equal("Reembolsado", full.Status);
        Assert.Equal(firstService.Price + secondService.Price, full.RefundedAmount);
        Assert.Equal(0m, full.NetPaidAmount);
        Assert.Equal(2, full.Refunds.Count);
        Assert.Contains(full.Refunds, item => item.AppointmentId == secondId && item.Reason == PaymentRules.AdminCancellationReason);
    }

    [Fact]
    public async Task ClientCancellationWithin24Hours_OnPaidAppointment_CancelsWithoutRefund()
    {
        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var service = (await GetServicesAsync(client)).Single(item => item.Name == "Lumbalgia");
        var (appointmentId, reference) = await InsertPaidAppointmentAsync(
            session.User.Id,
            session.User.Email,
            service,
            DateTime.UtcNow.AddHours(10));

        var cancel = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{appointmentId}/cancel",
            accessToken: session.AccessToken));

        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);
        var cancelled = await cancel.Content.ReadFromJsonAsync<AppointmentDto>(JsonOptions);
        Assert.Equal("Cancelada", cancelled!.Status);

        var payment = await AppointmentEndpointsTests.GetPaymentAsync(client, session.AccessToken, reference);
        Assert.Equal("Aprobado", payment.Status);
        Assert.Equal(service.Price, payment.NetPaidAmount);
        Assert.Equal(0m, payment.RefundedAmount);
        Assert.Empty(payment.Refunds);
    }

    [Fact]
    public async Task Webhook_RejectsInvalidSignature_AndConfirmsOrderWithValidSignature()
    {
        const string webhookSecret = "integration-webhook-secret";
        using var factory = _fixture.CreateFactory(new Dictionary<string, string?>
        {
            ["Payments:MercadoPago:WebhookSecret"] = webhookSecret
        });
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = false,
            AllowAutoRedirect = false
        });
        var session = await RegisterAsync(client);
        var serviceId = ServiceId(await GetServicesAsync(client), "Cervicalgia");
        var booking = await CreateBookingAsync(client, session.AccessToken, [serviceId], "2027-02-11", "07:00");
        var reference = booking.Payment!.Reference;

        string providerOrderId;
        using (var scope = factory.Services.CreateScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
            var order = await dbContext.PaymentOrders.AsNoTracking().SingleAsync(item => item.Reference == reference);
            providerOrderId = order.ProviderOrderId!;
            Assert.False(string.IsNullOrWhiteSpace(providerOrderId));

            // El cliente paga en el checkout simulado; el webhook será quien confirme la orden.
            var simulator = scope.ServiceProvider.GetRequiredService<IPaymentSimulator>();
            await simulator.SimulateAsync(providerOrderId, PaymentSimulationOutcome.Approved, CancellationToken.None);
        }

        const string requestId = "req-integration-1";
        const string ts = "1700000000";

        // Firma manipulada: se rechaza con 401 y la orden sigue pendiente.
        using (var invalid = new HttpRequestMessage(HttpMethod.Post, $"/api/payments/webhook?data.id={providerOrderId}&type=order"))
        {
            invalid.Headers.TryAddWithoutValidation("x-signature", $"ts={ts},v1={"0".PadLeft(64, '0')}");
            invalid.Headers.TryAddWithoutValidation("x-request-id", requestId);
            var response = await client.SendAsync(invalid);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        var stillPending = await AppointmentEndpointsTests.GetPaymentAsync(client, session.AccessToken, reference);
        Assert.Equal("Pendiente", stillPending.Status);

        // Firma válida: manifest = id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;
        var manifest = $"id:{providerOrderId.ToLowerInvariant()};request-id:{requestId};ts:{ts};";
        var signature = Convert.ToHexString(
            HMACSHA256.HashData(Encoding.UTF8.GetBytes(webhookSecret), Encoding.UTF8.GetBytes(manifest))).ToLowerInvariant();

        using (var valid = new HttpRequestMessage(HttpMethod.Post, $"/api/payments/webhook?data.id={providerOrderId}&type=order"))
        {
            valid.Headers.TryAddWithoutValidation("x-signature", $"ts={ts},v1={signature}");
            valid.Headers.TryAddWithoutValidation("x-request-id", requestId);
            var response = await client.SendAsync(valid);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        var confirmed = await AppointmentEndpointsTests.GetPaymentAsync(client, session.AccessToken, reference);
        Assert.Equal("Aprobado", confirmed.Status);
        Assert.Equal(booking.TotalPrice, confirmed.NetPaidAmount);
        Assert.All(confirmed.Appointments, item => Assert.Equal("Programada", item.Status));

        // Reintento del mismo webhook: responde 200 y no duplica el cobro.
        using (var repeated = new HttpRequestMessage(HttpMethod.Post, $"/api/payments/webhook?data.id={providerOrderId}&type=order"))
        {
            repeated.Headers.TryAddWithoutValidation("x-signature", $"ts={ts},v1={signature}");
            repeated.Headers.TryAddWithoutValidation("x-request-id", requestId);
            var response = await client.SendAsync(repeated);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        var afterRetry = await AppointmentEndpointsTests.GetPaymentAsync(client, session.AccessToken, reference);
        Assert.Equal("Aprobado", afterRetry.Status);
        Assert.Equal(booking.TotalPrice, afterRetry.NetPaidAmount);
        Assert.Empty(afterRetry.Refunds);
    }

    [Fact]
    public async Task Dashboard_CollectedCountsApprovedPayments_AndDropsAfterRefund_WhileRevenueStaysUnchanged()
    {
        using var client = CreateClient();
        using var adminClient = CreateClient();
        var session = await RegisterAsync(client);
        var admin = await LoginAsync(adminClient, "admin@demo.com", "Admin1234");
        var service = (await GetServicesAsync(client)).Single(item => item.Name == "Ventosas terapéuticas");

        var booking = await CreateBookingAsync(client, session.AccessToken, [service.Id], "2030-01-15", "07:00");
        await AppointmentEndpointsTests.PayAsync(client, session.AccessToken, booking.Payment!.Reference);

        var dashboard = await GetDashboardAsync(adminClient, admin.AccessToken, "2030-01-15", "2030-01-15");
        Assert.Equal(1, dashboard.Summary.TotalAppointments);
        Assert.Equal(1, dashboard.Summary.Scheduled);
        Assert.Equal(0m, dashboard.Summary.Revenue);
        Assert.Equal(service.Price, dashboard.Summary.Collected);

        var cancel = await client.SendAsync(Request(
            HttpMethod.Post,
            $"/api/appointments/{booking.Appointments[0].Id}/cancel",
            accessToken: session.AccessToken));
        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);

        var afterRefund = await GetDashboardAsync(adminClient, admin.AccessToken, "2030-01-15", "2030-01-15");
        Assert.Equal(1, afterRefund.Summary.TotalAppointments);
        Assert.Equal(1, afterRefund.Summary.Cancelled);
        Assert.Equal(0m, afterRefund.Summary.Revenue);
        Assert.Equal(0m, afterRefund.Summary.Collected);
    }

    [Fact]
    public async Task PaymentEndpoints_RequireAuthentication_AndUnknownReferenceReturnsNotFound()
    {
        using var anonymous = CreateClient();
        var withoutToken = await anonymous.GetAsync("/api/payments/FM-20270101-ABC");
        Assert.Equal(HttpStatusCode.Unauthorized, withoutToken.StatusCode);

        var simulateWithoutToken = await anonymous.PostAsJsonAsync(
            "/api/payments/FM-20270101-ABC/simulate",
            new { outcome = "approved" });
        Assert.Equal(HttpStatusCode.Unauthorized, simulateWithoutToken.StatusCode);

        using var client = CreateClient();
        var session = await RegisterAsync(client);
        var unknown = await client.SendAsync(Request(
            HttpMethod.Get,
            "/api/payments/FM-20270101-NOEXISTE",
            accessToken: session.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);

        var unknownSimulation = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/payments/FM-20270101-NOEXISTE/simulate",
            new { outcome = "approved" },
            session.AccessToken));
        Assert.Equal(HttpStatusCode.NotFound, unknownSimulation.StatusCode);
    }

    [Fact]
    public void FakePaymentProvider_IsRejectedInProduction()
    {
        var exception = Assert.ThrowsAny<Exception>(() => _fixture.CreateFactory(
            new Dictionary<string, string?>
            {
                ["Payments:Provider"] = "Fake",
                ["Payments:AllowFakeInProduction"] = "false"
            },
            "Production"));

        Assert.Contains("Fake no está permitido en Production", exception.ToString());
    }

    private HttpClient CreateClient()
    {
        return _fixture.Factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private async Task<(int AppointmentId, string Reference)> InsertPaidAppointmentAsync(
        string userId,
        string email,
        ServiceCatalogItem service,
        DateTime startUtc)
    {
        using var scope = _fixture.Factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();
        var nowUtc = DateTime.UtcNow;
        var reference = $"IT-{Guid.NewGuid():N}"[..24].ToUpperInvariant();
        var order = new PaymentOrder
        {
            Reference = reference,
            UserId = userId,
            Provider = "Demo",
            Amount = service.Price,
            Status = PaymentStatus.Aprobado,
            PayerEmail = email,
            StatusDetail = "accredited",
            IdempotencyKey = PaymentIdempotency.NewKey(),
            CreatedAtUtc = nowUtc,
            ExpiresAtUtc = nowUtc.AddMinutes(PaymentRules.HoldMinutes),
            LastSyncedAtUtc = nowUtc,
            PaidAtUtc = nowUtc
        };
        var appointment = new Appointment
        {
            UserId = userId,
            ServiceId = service.Id,
            ServiceName = service.Name,
            ServicePrice = service.Price,
            StartUtc = startUtc,
            EndUtc = startUtc.AddMinutes(BookingRules.AppointmentDurationMinutes),
            Status = AppointmentStatus.Programada,
            Notes = "Cita cercana pagada",
            CreatedAtUtc = nowUtc,
            PaymentOrder = order
        };
        order.Appointments.Add(appointment);
        dbContext.PaymentOrders.Add(order);
        await dbContext.SaveChangesAsync();
        return (appointment.Id, reference);
    }

    private static async Task<DashboardDto> GetDashboardAsync(
        HttpClient adminClient,
        string accessToken,
        string from,
        string to)
    {
        var response = await adminClient.SendAsync(Request(
            HttpMethod.Get,
            $"/api/admin/dashboard?from={from}&to={to}&month={from[..7]}",
            accessToken: accessToken));
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"Dashboard failed: {(int)response.StatusCode} {body}");
        return Assert.IsType<DashboardDto>(JsonSerializer.Deserialize<DashboardDto>(body, JsonOptions));
    }

    private static async Task<IReadOnlyList<ServiceCatalogItem>> GetServicesAsync(HttpClient client)
    {
        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services", JsonOptions);
        return Assert.IsAssignableFrom<IReadOnlyList<ServiceCatalogItem>>(services);
    }

    private static int ServiceId(IReadOnlyList<ServiceCatalogItem> services, string name) =>
        services.Single(service => service.Name == name).Id;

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

    private static async Task<AuthResponse> RegisterAsync(HttpClient client)
    {
        var email = $"pay-{Guid.NewGuid():N}@example.com";
        const string password = "Password1";
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/register",
            new
            {
                fullName = "Cliente Pagos",
                email,
                phone = "999888777",
                password,
                confirmPassword = password
            }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));
    }

    private static async Task<AuthResponse> LoginAsync(HttpClient client, string email, string password)
    {
        var response = await client.SendAsync(Request(
            HttpMethod.Post,
            "/api/auth/login",
            new { email, password }));

        var body = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return Assert.IsType<AuthResponse>(JsonSerializer.Deserialize<AuthResponse>(body, JsonOptions));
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
}
