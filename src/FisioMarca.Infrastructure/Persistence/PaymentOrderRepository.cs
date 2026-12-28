using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>
/// Acceso EF Core a órdenes de pago. El bloqueo exclusivo usa el mismo recurso de agenda que
/// las reservas (sp_getapplock) para que un pago confirmado y una nueva reserva no compitan
/// por la misma franja.
/// </summary>
public sealed class PaymentOrderRepository : IPaymentOrderRepository
{
    private const string BookingLockSql = """
        DECLARE @lockResult int;
        EXEC @lockResult = sp_getapplock
            @Resource = N'FisioMarca.BookingAgenda',
            @LockMode = N'Exclusive',
            @LockOwner = N'Transaction',
            @LockTimeout = 15000;
        IF @lockResult < 0
            THROW 51000, N'No se pudo bloquear la agenda para procesar el pago.', 1;
        """;

    private readonly FisioMarcaDbContext _dbContext;

    public PaymentOrderRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<PaymentOrder?> GetByReferenceAsync(string reference, CancellationToken cancellationToken)
    {
        return await IncludeDetails(_dbContext.PaymentOrders)
            .FirstOrDefaultAsync(order => order.Reference == reference, cancellationToken);
    }

    public async Task<PaymentOrder?> GetByIdAsync(int paymentOrderId, CancellationToken cancellationToken)
    {
        return await IncludeDetails(_dbContext.PaymentOrders)
            .FirstOrDefaultAsync(order => order.Id == paymentOrderId, cancellationToken);
    }

    public async Task<PaymentOrder?> GetByProviderOrderIdAsync(string providerOrderId, CancellationToken cancellationToken)
    {
        return await IncludeDetails(_dbContext.PaymentOrders)
            .FirstOrDefaultAsync(order => order.ProviderOrderId == providerOrderId, cancellationToken);
    }

    public async Task<IReadOnlyList<PaymentOrder>> GetExpiredPendingAsync(
        DateTime nowUtc,
        int maxRows,
        CancellationToken cancellationToken)
    {
        return await _dbContext.PaymentOrders
            .AsNoTracking()
            .Where(order => order.Status == PaymentStatus.Pendiente && order.ExpiresAtUtc <= nowUtc)
            .OrderBy(order => order.ExpiresAtUtc)
            .Take(maxRows)
            .ToListAsync(cancellationToken);
    }

    public void Add(PaymentOrder order)
    {
        _dbContext.PaymentOrders.Add(order);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task<T> WithExclusiveLockAsync<T>(
        Func<CancellationToken, Task<T>> action,
        CancellationToken cancellationToken)
    {
        await using var transaction = await _dbContext.Database.BeginTransactionAsync(cancellationToken);
        await _dbContext.Database.ExecuteSqlRawAsync(BookingLockSql, cancellationToken);

        try
        {
            var result = await action(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private static IQueryable<PaymentOrder> IncludeDetails(IQueryable<PaymentOrder> query)
    {
        return query
            .Include(order => order.Appointments)
            .Include(order => order.Refunds);
    }
}
