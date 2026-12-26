using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Admin;

/// <summary>Acceso a datos para la gestión de servicios desde el panel.</summary>
public interface IAdminCatalogRepository
{
    Task<IReadOnlyList<Service>> GetAllServicesAsync(CancellationToken cancellationToken);

    Task<Service?> GetServiceByIdAsync(int serviceId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Category>> GetAllCategoriesAsync(CancellationToken cancellationToken);

    Task<Category?> GetCategoryByIdAsync(int categoryId, CancellationToken cancellationToken);

    void AddService(Service service);

    Task SaveChangesAsync(CancellationToken cancellationToken);
}
