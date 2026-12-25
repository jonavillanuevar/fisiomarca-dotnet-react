namespace FisioMarca.Domain.Entities;

/// <summary>
/// Servicio de fisioterapia que se muestra en el catálogo y se puede reservar.
/// Todas las citas duran 45 minutos fijos (ver <see cref="BookingRules.AppointmentDurationMinutes"/>).
/// </summary>
public class Service
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Precio en soles (S/).</summary>
    public decimal Price { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public int? CategoryId { get; set; }

    public Category? Category { get; set; }
}
