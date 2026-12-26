namespace FisioMarca.Application.DTOs;

/// <summary>Servicio tal como lo ve el panel de administración (incluye inactivos).</summary>
public sealed record AdminServiceItem(
    int Id,
    string Name,
    string? Description,
    decimal Price,
    string? ImageUrl,
    int? CategoryId,
    string? CategoryName,
    bool IsActive);

public sealed record AdminCategoryItem(int Id, string Name, bool IsActive);

public sealed record SaveServiceCommand(
    string? Name,
    string? Description,
    decimal Price,
    int? CategoryId,
    string? ImageUrl,
    bool IsActive);
