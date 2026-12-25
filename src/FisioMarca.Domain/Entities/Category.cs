namespace FisioMarca.Domain.Entities;

/// <summary>
/// Categoría que agrupa servicios del catálogo (por ejemplo, "Neurología Funcional").
/// En la v2 las categorías solo se cargan desde los datos semilla.
/// </summary>
public class Category
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<Service> Services { get; set; } = new List<Service>();
}
