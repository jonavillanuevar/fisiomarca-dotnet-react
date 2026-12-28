namespace FisioMarca.Domain;

/// <summary>
/// Estados de una orden de pago. Pendiente mientras el cliente está en el checkout;
/// Aprobado cuando Mercado Pago confirma el cobro; Rechazado/Expirado/Cancelado cuando
/// no hubo cobro y se libera la franja; ReembolsoParcial/Reembolsado tras devoluciones.
/// </summary>
public enum PaymentStatus
{
    Pendiente,
    Aprobado,
    Rechazado,
    Expirado,
    Cancelado,
    ReembolsoParcial,
    Reembolsado
}
