namespace FisioMarca.Api.Contracts;

public sealed class CreateAppointmentRequest
{
    public List<int>? ServiceIds { get; set; }

    /// <summary>Fecha local de Lima en formato yyyy-MM-dd.</summary>
    public string? Date { get; set; }

    /// <summary>Hora local de Lima en formato HH:mm.</summary>
    public string? StartTime { get; set; }

    public string? Notes { get; set; }
}

public sealed class RescheduleAppointmentRequest
{
    public string? Date { get; set; }

    public string? StartTime { get; set; }

    /// <summary>Servicio opcional; si se omite se mantiene el servicio actual de la cita.</summary>
    public int? ServiceId { get; set; }
}
