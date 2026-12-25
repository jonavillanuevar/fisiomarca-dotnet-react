using FisioMarca.Application.Catalog;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Tests.Unit;

/// <summary>
/// Tests unitarios del caso de uso CatalogService.
/// Se usa un repositorio falso en memoria para aislar la lógica de aplicación.
/// </summary>
public class CatalogServiceTests
{
    [Fact]
    public async Task GetServicesAsync_ShouldNormalizeFilter_AndMapServicesToDtos()
    {
        // Arrange
        var category = new Category { Id = 2, Name = "Masajes y Técnicas Manuales" };
        var service = new Service
        {
            Id = 10,
            Name = "Masaje reductor",
            Description = "Técnica manual",
            Price = 80m,
            ImageUrl = "/images/services/masaje-reductor.webp",
            CategoryId = category.Id,
            Category = category
        };

        var repository = new FakeServiceRepository
        {
            Services = [service]
        };
        var catalogService = new CatalogService(repository);

        // Act
        var result = await catalogService.GetServicesAsync(
            new ServiceCatalogFilter(Search: "  masaje  ", CategoryId: 2, MaxPrice: 80m));

        // Assert
        var filter = Assert.Single(repository.ReceivedFilters);
        Assert.Equal("masaje", filter.Search);
        Assert.Equal(2, filter.CategoryId);
        Assert.Equal(80m, filter.MaxPrice);

        var dto = Assert.Single(result);
        Assert.Equal(10, dto.Id);
        Assert.Equal("Masaje reductor", dto.Name);
        Assert.Equal("Técnica manual", dto.Description);
        Assert.Equal(80m, dto.Price);
        Assert.Equal("/images/services/masaje-reductor.webp", dto.ImageUrl);
        Assert.Equal(2, dto.CategoryId);
        Assert.Equal("Masajes y Técnicas Manuales", dto.CategoryName);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task GetServicesAsync_WithEmptySearch_ShouldSendNullSearch(string? search)
    {
        // Arrange
        var repository = new FakeServiceRepository();
        var catalogService = new CatalogService(repository);

        // Act
        await catalogService.GetServicesAsync(new ServiceCatalogFilter(Search: search));

        // Assert
        var filter = Assert.Single(repository.ReceivedFilters);
        Assert.Null(filter.Search);
    }

    [Fact]
    public async Task GetServicesAsync_ShouldIgnoreOutOfRangeCategoryAndPrice()
    {
        // Arrange
        var repository = new FakeServiceRepository();
        var catalogService = new CatalogService(repository);

        // Act
        await catalogService.GetServicesAsync(new ServiceCatalogFilter(CategoryId: 0, MaxPrice: -10m));

        // Assert
        var filter = Assert.Single(repository.ReceivedFilters);
        Assert.Null(filter.CategoryId);
        Assert.Null(filter.MaxPrice);
    }

    [Fact]
    public async Task GetServicesAsync_WithNullFilter_ShouldUseEmptyFilter()
    {
        // Arrange
        var repository = new FakeServiceRepository();
        var catalogService = new CatalogService(repository);

        // Act
        var result = await catalogService.GetServicesAsync(filter: null);

        // Assert
        var filter = Assert.Single(repository.ReceivedFilters);
        Assert.Null(filter.Search);
        Assert.Null(filter.CategoryId);
        Assert.Null(filter.MaxPrice);
        Assert.Empty(result);
    }

    [Fact]
    public async Task GetCategoriesAsync_ShouldReturnActiveCategoriesMappedToDtos()
    {
        // Arrange
        var repository = new FakeServiceRepository
        {
            Categories =
            [
                new Category
                {
                    Id = 1,
                    Name = "Neurología Funcional",
                    Description = "Rehabilitación neurológica",
                    ImageUrl = "/images/services/paralisis-facial.webp"
                }
            ]
        };
        var catalogService = new CatalogService(repository);

        // Act
        var result = await catalogService.GetCategoriesAsync();

        // Assert
        var dto = Assert.Single(result);
        Assert.Equal(1, dto.Id);
        Assert.Equal("Neurología Funcional", dto.Name);
        Assert.Equal("Rehabilitación neurológica", dto.Description);
        Assert.Equal("/images/services/paralisis-facial.webp", dto.ImageUrl);
    }

    /// <summary>
    /// Repositorio falso: devuelve los datos configurados y guarda los filtros recibidos
    /// para que el test pueda comprobar qué le pasó el caso de uso.
    /// </summary>
    private sealed class FakeServiceRepository : IServiceRepository
    {
        public IReadOnlyList<Service> Services { get; init; } = [];

        public IReadOnlyList<Category> Categories { get; init; } = [];

        public List<ServiceCatalogFilter> ReceivedFilters { get; } = [];

        public Task<IReadOnlyList<Service>> GetActiveAsync(
            ServiceCatalogFilter filter,
            CancellationToken cancellationToken)
        {
            ReceivedFilters.Add(filter);
            return Task.FromResult(Services);
        }

        public Task<IReadOnlyList<Category>> GetActiveCategoriesAsync(CancellationToken cancellationToken)
        {
            return Task.FromResult(Categories);
        }
    }
}
