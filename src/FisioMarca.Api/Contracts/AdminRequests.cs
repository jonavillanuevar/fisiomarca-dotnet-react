namespace FisioMarca.Api.Contracts;

public sealed class SaveServiceRequest
{
    public string? Name { get; set; }

    public string? Description { get; set; }

    public decimal Price { get; set; }

    public int? CategoryId { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;
}
