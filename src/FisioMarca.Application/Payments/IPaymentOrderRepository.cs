using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Payments;

/// <summary>
/// Acceso a órdenes de pago. Las lecturas devuelven la orden rastreada junto con sus citas
/// y devoluciones para poder actualizarla dentro del mismo caso de uso.
/// </summary>
public interface IPaymentOrderRepository
{
    Task<PaymentOrder?> GetByReferenceAsync(string reference, CancellationToken cancellationToken);

    Task<PaymentOrder?> GetByIdAsync(int paymentOrderId, CancellationToken cancellationToken);

    Task<PaymentOrder?> GetByProviderOrderIdAsync(string providerOrderId, CancellationToken cancellationToken);

    /// <summary>Órdenes pendientes cuya retención ya venció (sin rastrear, para el proceso de expiración).</summary>
    Task<IReadOnlyList<PaymentOrder>> GetExpiredPendingAsync(
        DateTime nowUtc,
        int maxRows,
        CancellationToken cancellationToken);

    void Add(PaymentOrder order);

    Task SaveChangesAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Bloqueo exclusivo (transacción + sp_getapplock con el mismo recurso que la agenda)
    /// para que pagos, webhooks, expiraciones y cancelaciones no compitan por la misma franja.
    /// </summary>
    Task<T> WithExclusiveLockAsync<T>(
        Func<CancellationToken, Task<T>> action,
        CancellationToken cancellationToken);
}
