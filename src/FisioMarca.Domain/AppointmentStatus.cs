namespace FisioMarca.Domain;

/// <summary>
/// Estados de una cita. PendientePago retiene la franja mientras el cliente paga (máximo 15 minutos);
/// los estados finales (Atendida y Cancelada) no se revierten.
/// </summary>
public enum AppointmentStatus
{
    Programada,
    Atendida,
    Cancelada,
    PendientePago
}
