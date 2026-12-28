namespace FisioMarca.Domain.Entities;

/// <summary>Registro de una devolución (total o parcial) asociada a una orden de pago.</summary>
public class PaymentRefund
{
    public int Id { get; set; }

    public int PaymentOrderId { get; set; }

    public PaymentOrder? PaymentOrder { get; set; }

    /// <summary>Cita cancelada que originó la devolución, si aplica.</summary>
    public int? AppointmentId { get; set; }

    public decimal Amount { get; set; }

    /// <summary>CancelacionCliente, CancelacionAdmin o PagoTardio.</summary>
    public string Reason { get; set; } = string.Empty;

    public string IdempotencyKey { get; set; } = string.Empty;

    /// <summary>Id de la devolución en el proveedor (puede ser null en datos semilla).</summary>
    public string? ProviderRefundId { get; set; }

    public DateTime CreatedAtUtc { get; set; }
}
