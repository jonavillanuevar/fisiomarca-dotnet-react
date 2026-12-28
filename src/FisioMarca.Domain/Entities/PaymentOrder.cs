namespace FisioMarca.Domain.Entities;

/// <summary>
/// Orden de pago (Checkout Pro) que agrupa de 1 a 3 citas consecutivas de una misma reserva.
/// Mientras está Pendiente, las citas retienen la franja hasta ExpiresAtUtc.
/// </summary>
public class PaymentOrder
{
    public int Id { get; set; }

    /// <summary>Referencia propia (external_reference en Mercado Pago), única y segura para URLs.</summary>
    public string Reference { get; set; } = string.Empty;

    /// <summary>Id del usuario (Identity) que realizó la reserva.</summary>
    public string UserId { get; set; } = string.Empty;

    /// <summary>Proveedor que procesó la orden: Fake, MercadoPago o Demo (semilla).</summary>
    public string Provider { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public PaymentStatus Status { get; set; } = PaymentStatus.Pendiente;

    /// <summary>Id de la orden en el proveedor (por ejemplo ORD... de Mercado Pago).</summary>
    public string? ProviderOrderId { get; set; }

    /// <summary>Id de la transacción de pago aprobada; necesario para reembolsos parciales.</summary>
    public string? ProviderPaymentId { get; set; }

    public string? CheckoutUrl { get; set; }

    public string? PayerEmail { get; set; }

    /// <summary>Último detalle informado por el proveedor (por ejemplo accredited o rejected_by_issuer).</summary>
    public string? StatusDetail { get; set; }

    /// <summary>Clave de idempotencia usada al crear la orden en el proveedor.</summary>
    public string IdempotencyKey { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; }

    /// <summary>Fin de la retención de la franja mientras el pago está pendiente.</summary>
    public DateTime ExpiresAtUtc { get; set; }

    public DateTime? LastSyncedAtUtc { get; set; }

    public DateTime? PaidAtUtc { get; set; }

    public decimal RefundedAmount { get; set; }

    public ICollection<Appointment> Appointments { get; set; } = [];

    public ICollection<PaymentRefund> Refunds { get; set; } = [];

    /// <summary>Dinero neto cobrado y no devuelto. Es 0 si nunca se aprobó el pago.</summary>
    public decimal NetPaidAmount =>
        Status is PaymentStatus.Aprobado or PaymentStatus.ReembolsoParcial
            ? Math.Max(0m, Amount - RefundedAmount)
            : 0m;

    public bool HasApprovedPayment => Status is PaymentStatus.Aprobado or PaymentStatus.ReembolsoParcial;
}
