using FisioMarca.Application.Admin;
using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

/// <summary>Implementación EF Core para la gestión de servicios del panel.</summary>
public sealed class AdminCatalogRepository : IAdminCatalogRepository
{
    private readonly FisioMarcaDbContext _dbContext;

    public AdminCatalogRepository(FisioMarcaDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<Service>> GetAllServicesAsync(CancellationToken cancellationToken)
    {
        return await _dbContext.Services
            .AsNoTracking()
            .Include(service => service.Category)
            .OrderBy(service => service.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<Service?> GetServiceByIdAsync(int serviceId, CancellationToken cancellationToken)
    {
        return await _dbContext.Services
            .Include(service => service.Category)
            .FirstOrDefaultAsync(service => service.Id == serviceId, cancellationToken);
    }

    public async Task<IReadOnlyList<Category>> GetAllCategoriesAsync(CancellationToken cancellationToken)
    {
        return await _dbContext.Categories
            .AsNoTracking()
            .OrderBy(category => category.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<Category?> GetCategoryByIdAsync(int categoryId, CancellationToken cancellationToken)
    {
        return await _dbContext.Categories.FirstOrDefaultAsync(category => category.Id == categoryId, cancellationToken);
    }

    public void AddService(Service service)
    {
        _dbContext.Services.Add(service);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        await _dbContext.SaveChangesAsync(cancellationToken);
    }
}
