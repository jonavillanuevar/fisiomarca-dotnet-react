using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Admin;

/// <summary>
/// Gestión de servicios del panel: listar todos (incluidos inactivos), crear y editar.
/// Las categorías solo se consultan; no se crean ni eliminan desde la aplicación.
/// </summary>
public sealed class AdminCatalogService
{
    private const int MaxNameLength = 150;
    private const int MaxDescriptionLength = 1000;
    private const int MaxImageUrlLength = 500;

    private readonly IAdminCatalogRepository _repository;

    public AdminCatalogService(IAdminCatalogRepository repository)
    {
        _repository = repository;
    }

    public async Task<IReadOnlyList<AdminServiceItem>> GetServicesAsync(CancellationToken cancellationToken = default)
    {
        var services = await _repository.GetAllServicesAsync(cancellationToken);
        return services.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<AdminCategoryItem>> GetCategoriesAsync(CancellationToken cancellationToken = default)
    {
        var categories = await _repository.GetAllCategoriesAsync(cancellationToken);
        return categories.Select(category => new AdminCategoryItem(category.Id, category.Name, category.IsActive)).ToList();
    }

    public async Task<BookingResult<AdminServiceItem>> CreateAsync(
        SaveServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await ValidateAsync(command, cancellationToken);
        if (validation.Error is not null)
        {
            return BookingResult<AdminServiceItem>.Fail(BookingError.Validation, validation.Error);
        }

        var service = new Service
        {
            Name = validation.Name!,
            Description = validation.Description,
            Price = validation.Price,
            ImageUrl = validation.ImageUrl,
            IsActive = command.IsActive,
            CategoryId = validation.Category?.Id,
            Category = validation.Category
        };

        _repository.AddService(service);
        await _repository.SaveChangesAsync(cancellationToken);

        return BookingResult<AdminServiceItem>.Ok(ToDto(service));
    }

    public async Task<BookingResult<AdminServiceItem>> UpdateAsync(
        int serviceId,
        SaveServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var service = await _repository.GetServiceByIdAsync(serviceId, cancellationToken);
        if (service is null)
        {
            return BookingResult<AdminServiceItem>.Fail(BookingError.NotFound, "Servicio no encontrado.");
        }

        var validation = await ValidateAsync(command, cancellationToken);
        if (validation.Error is not null)
        {
            return BookingResult<AdminServiceItem>.Fail(BookingError.Validation, validation.Error);
        }

        service.Name = validation.Name!;
        service.Description = validation.Description;
        service.Price = validation.Price;
        service.ImageUrl = validation.ImageUrl;
        service.IsActive = command.IsActive;
        service.CategoryId = validation.Category?.Id;
        service.Category = validation.Category;

        await _repository.SaveChangesAsync(cancellationToken);

        return BookingResult<AdminServiceItem>.Ok(ToDto(service));
    }

    private async Task<ValidatedService> ValidateAsync(
        SaveServiceCommand command,
        CancellationToken cancellationToken)
    {
        var name = command.Name?.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return ValidatedService.Invalid("El nombre del servicio es obligatorio.");
        }

        if (name.Length > MaxNameLength)
        {
            return ValidatedService.Invalid($"El nombre no puede superar los {MaxNameLength} caracteres.");
        }

        if (command.Price <= 0)
        {
            return ValidatedService.Invalid("El precio debe ser mayor a 0.");
        }

        if (command.Price > 99999m)
        {
            return ValidatedService.Invalid("El precio es demasiado alto.");
        }

        var description = Normalize(command.Description);
        if (description is not null && description.Length > MaxDescriptionLength)
        {
            return ValidatedService.Invalid($"La descripción no puede superar los {MaxDescriptionLength} caracteres.");
        }

        var imageUrl = Normalize(command.ImageUrl);
        if (imageUrl is not null && imageUrl.Length > MaxImageUrlLength)
        {
            return ValidatedService.Invalid($"La URL de imagen no puede superar los {MaxImageUrlLength} caracteres.");
        }

        Category? category = null;
        if (command.CategoryId is not null)
        {
            category = await _repository.GetCategoryByIdAsync(command.CategoryId.Value, cancellationToken);
            if (category is null)
            {
                return ValidatedService.Invalid("La categoría seleccionada no existe.");
            }
        }

        return ValidatedService.Valid(name, description, Math.Round(command.Price, 2, MidpointRounding.AwayFromZero), imageUrl, category);
    }

    private static string? Normalize(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
    }

    private static AdminServiceItem ToDto(Service service) => new(
        service.Id,
        service.Name,
        service.Description,
        service.Price,
        service.ImageUrl,
        service.CategoryId,
        service.Category?.Name,
        service.IsActive);

    private sealed record ValidatedService(
        string? Error,
        string? Name,
        string? Description,
        decimal Price,
        string? ImageUrl,
        Category? Category)
    {
        public static ValidatedService Invalid(string error) => new(error, null, null, 0m, null, null);

        public static ValidatedService Valid(
            string name,
            string? description,
            decimal price,
            string? imageUrl,
            Category? category) => new(null, name, description, price, imageUrl, category);
    }
}
