namespace FisioMarca.Domain.Entities;

/// <summary>
/// Cita de un cliente para un servicio. Guarda una instantánea del nombre y del precio
/// del servicio al momento de reservar o reprogramar. Todas duran 45 minutos.
/// </summary>
public class Appointment
{
    public int Id { get; set; }

    /// <summary>Id del usuario (Identity) dueño de la cita.</summary>
    public string UserId { get; set; } = string.Empty;

    public int ServiceId { get; set; }

    public Service? Service { get; set; }

    /// <summary>Nombre del servicio congelado al reservar o reprogramar.</summary>
    public string ServiceName { get; set; } = string.Empty;

    /// <summary>Precio en soles congelado al reservar o reprogramar.</summary>
    public decimal ServicePrice { get; set; }

    public DateTime StartUtc { get; set; }

    public DateTime EndUtc { get; set; }

    public AppointmentStatus Status { get; set; } = AppointmentStatus.Programada;

    public string? Notes { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    /// <summary>Orden de pago que cobró esta cita (null en citas antiguas o insertadas sin pago).</summary>
    public int? PaymentOrderId { get; set; }

    public PaymentOrder? PaymentOrder { get; set; }

    public bool IsFinal => Status is AppointmentStatus.Atendida or AppointmentStatus.Cancelada;

    public bool IsHold => Status == AppointmentStatus.PendientePago;
}
