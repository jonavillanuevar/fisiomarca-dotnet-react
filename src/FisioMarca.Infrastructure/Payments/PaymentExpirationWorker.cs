using FisioMarca.Application.Payments;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace FisioMarca.Infrastructure.Payments;

/// <summary>
/// Proceso en segundo plano que libera las franjas de reservas sin pagar cuando vencen los
/// 15 minutos de retención. Antes de liberar consulta al proveedor por si el pago se aprobó.
/// </summary>
public sealed class PaymentExpirationWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly PaymentOptions _options;
    private readonly ILogger<PaymentExpirationWorker> _logger;

    public PaymentExpirationWorker(
        IServiceScopeFactory scopeFactory,
        PaymentOptions options,
        ILogger<PaymentExpirationWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _options = options;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var interval = TimeSpan.FromSeconds(Math.Clamp(_options.ExpirationCheckIntervalSeconds, 5, 300));
        using var timer = new PeriodicTimer(interval);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RunOnceAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Falló la revisión de reservas pendientes de pago.");
            }

            try
            {
                await timer.WaitForNextTickAsync(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    private async Task RunOnceAsync(CancellationToken cancellationToken)
    {
        await using var scope = _scopeFactory.CreateAsyncScope();
        var paymentService = scope.ServiceProvider.GetRequiredService<PaymentService>();
        var expired = await paymentService.ExpireStaleOrdersAsync(cancellationToken);
        if (expired > 0)
        {
            _logger.LogInformation("Se liberaron {Count} reservas vencidas sin pago.", expired);
        }
    }
}
