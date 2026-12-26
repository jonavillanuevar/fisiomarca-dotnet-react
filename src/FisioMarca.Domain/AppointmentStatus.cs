namespace FisioMarca.Domain;

/// <summary>Estados de una cita. Los estados finales (Atendida y Cancelada) no se revierten.</summary>
public enum AppointmentStatus
{
    Programada,
    Atendida,
    Cancelada
}
