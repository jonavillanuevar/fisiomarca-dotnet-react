using System.Net;
using System.Text;
using FisioMarca.Application.Payments;
using FisioMarca.Infrastructure.Payments;
using Microsoft.Extensions.Logging.Abstractions;

namespace FisioMarca.Tests.Unit;

public class MercadoPagoPaymentGatewayTests
{
    [Fact]
    public async Task RefundAsync_OrderShapedResponse_ReadsRefundIdFromTransactions()
    {
        const string body = """
            {
              "id": "ORDTST01ORDER0001",
              "status": "refunded",
              "status_detail": "refunded",
              "transactions": {
                "payments": [
                  { "id": "PAY01", "amount": "70.00", "paid_amount": "70.00", "status": "refunded", "refunded_amount": "70.00" }
                ],
                "refunds": [
                  { "id": "REF01PROCESSED", "amount": "70.00", "status": "processed", "status_detail": "accredited" },
                  { "id": "REF01REJECTED", "amount": "70.00", "status": "rejected", "status_detail": "rejected" }
                ]
              }
            }
            """;
        var gateway = CreateGateway(body);

        var result = await gateway.RefundAsync(
            new PaymentRefundRequest("ORDTST01ORDER0001", 70m, IsTotal: true, ProviderPaymentId: null, "key-1"),
            CancellationToken.None);

        Assert.Equal("REF01PROCESSED", result.ProviderRefundId);
        Assert.Equal(PaymentGatewayStatus.Refunded, result.Status);
        Assert.Equal(70m, result.Amount);
    }

    [Fact]
    public async Task RefundAsync_RefundResourceResponse_FallsBackToRootId()
    {
        const string body = """
            { "id": "REF01ROOT0001", "status": "refunded", "status_detail": "refunded", "amount": "30.00" }
            """;
        var gateway = CreateGateway(body);

        var result = await gateway.RefundAsync(
            new PaymentRefundRequest("ORDTST01ORDER0001", 30m, IsTotal: false, ProviderPaymentId: "PAY01", "key-2"),
            CancellationToken.None);

        Assert.Equal("REF01ROOT0001", result.ProviderRefundId);
        Assert.Equal(PaymentGatewayStatus.Refunded, result.Status);
    }

    [Fact]
    public async Task GetOrderAsync_ApprovedOrderWithProcessedPayment_ReadsPaymentIdAndPaidAmount()
    {
        const string body = """
            {
              "id": "ORDTST01ORDER0001",
              "status": "processed",
              "status_detail": "accredited",
              "total_amount": "65.00",
              "total_paid_amount": "65.00",
              "transactions": {
                "payments": [
                  { "id": "PAY01APPROVED", "amount": "65", "paid_amount": "65", "status": "processed", "status_detail": "accredited" }
                ]
              }
            }
            """;
        var gateway = CreateGateway(body);

        var snapshot = await gateway.GetOrderAsync("ORDTST01ORDER0001", CancellationToken.None);

        Assert.Equal(PaymentGatewayStatus.Approved, snapshot.Status);
        Assert.Equal("PAY01APPROVED", snapshot.ProviderPaymentId);
        Assert.Equal(65m, snapshot.PaidAmount);
        Assert.Equal(0m, snapshot.RefundedAmount);
        Assert.Equal("accredited", snapshot.StatusDetail);
    }

    [Fact]
    public async Task GetOrderAsync_RejectedAttemptWaitingRetry_StaysPendingWithoutPaymentId()
    {
        const string body = """
            {
              "id": "ORDTST01ORDER0001",
              "status": "action_required",
              "status_detail": "waiting_retry",
              "total_amount": "90.00",
              "transactions": {
                "payments": [
                  { "id": "PAY01FAILED", "amount": "90", "status": "failed", "status_detail": "rejected_by_issuer" }
                ]
              }
            }
            """;
        var gateway = CreateGateway(body);

        var snapshot = await gateway.GetOrderAsync("ORDTST01ORDER0001", CancellationToken.None);

        Assert.Equal(PaymentGatewayStatus.Pending, snapshot.Status);
        Assert.Null(snapshot.ProviderPaymentId);
        Assert.Equal(0m, snapshot.PaidAmount);
        Assert.Equal("waiting_retry", snapshot.StatusDetail);
    }

    [Fact]
    public async Task GetOrderAsync_RefundedOrder_SumsProcessedRefundsAndOmitsFailedOnes()
    {
        const string body = """
            {
              "id": "ORDTST01ORDER0001",
              "status": "refunded",
              "status_detail": "refunded",
              "total_amount": "70.00",
              "total_paid_amount": "70.00",
              "transactions": {
                "payments": [
                  { "id": "PAY01REFUNDED", "amount": "70", "paid_amount": "70", "status": "refunded", "status_detail": "refunded" }
                ],
                "refunds": [
                  { "id": "REF01OK", "amount": "70.00", "status": "processed", "status_detail": "accredited" },
                  { "id": "REF01KO", "amount": "10.00", "status": "rejected", "status_detail": "rejected" }
                ]
              }
            }
            """;
        var gateway = CreateGateway(body);

        var snapshot = await gateway.GetOrderAsync("ORDTST01ORDER0001", CancellationToken.None);

        Assert.Equal(PaymentGatewayStatus.Refunded, snapshot.Status);
        Assert.Equal(70m, snapshot.RefundedAmount);
        Assert.Null(snapshot.ProviderPaymentId);
    }

    private static MercadoPagoPaymentGateway CreateGateway(string responseBody)
    {
        var handler = new StubHandler(responseBody);
        var httpClient = new HttpClient(handler) { BaseAddress = new Uri("https://api.mercadopago.test") };
        var options = new MercadoPagoOptions { AccessToken = "APP_USR-test-token" };
        return new MercadoPagoPaymentGateway(
            httpClient,
            options,
            NullLogger<MercadoPagoPaymentGateway>.Instance);
    }

    private sealed class StubHandler(string responseBody) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            var response = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(responseBody, Encoding.UTF8, "application/json")
            };
            return Task.FromResult(response);
        }
    }
}
