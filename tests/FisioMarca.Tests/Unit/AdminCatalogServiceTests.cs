using FisioMarca.Application.Admin;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Tests.Unit;

public class AdminCatalogServiceTests
{
    [Fact]
    public async Task Create_TrimsFields_RoundsPrice_AndAssignsCategory()
    {
        var repo = new FakeAdminCatalogRepository();
        repo.Categories.Add(new Category { Id = 2, Name = "Masajes y Técnicas Manuales", IsActive = true });
        var service = new AdminCatalogService(repo);

        var result = await service.CreateAsync(new SaveServiceCommand(
            "  Masaje nuevo  ",
            "  Descripción  ",
            75.555m,
            2,
            "  /images/services/relajante.webp  ",
            true));

        Assert.True(result.Succeeded);
        var created = result.Value!;
        Assert.Equal("Masaje nuevo", created.Name);
        Assert.Equal("Descripción", created.Description);
        Assert.Equal(75.56m, created.Price);
        Assert.Equal(2, created.CategoryId);
        Assert.Equal("Masajes y Técnicas Manuales", created.CategoryName);
        Assert.True(created.IsActive);
        Assert.Single(repo.Services);
    }

    [Theory]
    [InlineData("   ", 50, null)]
    [InlineData("Servicio", 0, null)]
    [InlineData("Servicio", -5, null)]
    [InlineData("Servicio", 50, 999)]
    public async Task Create_InvalidData_FailsValidation(string name, decimal price, int? categoryId)
    {
        var repo = new FakeAdminCatalogRepository();
        repo.Categories.Add(new Category { Id = 2, Name = "Masajes y Técnicas Manuales", IsActive = true });
        var service = new AdminCatalogService(repo);

        var result = await service.CreateAsync(new SaveServiceCommand(name, null, price, categoryId, null, true));

        Assert.False(result.Succeeded);
        Assert.Equal(BookingError.Validation, result.ErrorType);
        Assert.Empty(repo.Services);
    }

    [Fact]
    public async Task Update_ChangesFieldsAndDeactivates_AndReturnsNotFoundWhenMissing()
    {
        var repo = new FakeAdminCatalogRepository();
        repo.Categories.Add(new Category { Id = 1, Name = "Categoría", IsActive = true });
        var existing = new Service { Id = 5, Name = "Viejo", Price = 50m, IsActive = true };
        repo.Services.Add(existing);
        var service = new AdminCatalogService(repo);

        var updated = await service.UpdateAsync(5, new SaveServiceCommand("Nuevo", null, 60m, 1, null, false));
        Assert.True(updated.Succeeded);
        Assert.Equal("Nuevo", existing.Name);
        Assert.Equal(60m, existing.Price);
        Assert.False(existing.IsActive);
        Assert.Equal("Categoría", updated.Value!.CategoryName);

        var missing = await service.UpdateAsync(99, new SaveServiceCommand("X", null, 10m, null, null, true));
        Assert.False(missing.Succeeded);
        Assert.Equal(BookingError.NotFound, missing.ErrorType);
    }

    private sealed class FakeAdminCatalogRepository : IAdminCatalogRepository
    {
        public List<Service> Services { get; } = [];

        public List<Category> Categories { get; } = [];

        public Task<IReadOnlyList<Service>> GetAllServicesAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Service>>(Services.OrderBy(service => service.Name).ToList());

        public Task<Service?> GetServiceByIdAsync(int serviceId, CancellationToken cancellationToken) =>
            Task.FromResult(Services.FirstOrDefault(service => service.Id == serviceId));

        public Task<IReadOnlyList<Category>> GetAllCategoriesAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Category>>(Categories.OrderBy(category => category.Name).ToList());

        public Task<Category?> GetCategoryByIdAsync(int categoryId, CancellationToken cancellationToken) =>
            Task.FromResult(Categories.FirstOrDefault(category => category.Id == categoryId));

        public void AddService(Service service)
        {
            service.Id = Services.Count == 0 ? 1 : Services.Max(item => item.Id) + 1;
            Services.Add(service);
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
