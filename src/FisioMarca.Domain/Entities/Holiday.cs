namespace FisioMarca.Domain.Entities;

/// <summary>Feriado nacional del Perú en el que la clínica no atiende.</summary>
public class Holiday
{
    public int Id { get; set; }

    public DateOnly Date { get; set; }

    public string Name { get; set; } = string.Empty;
}
