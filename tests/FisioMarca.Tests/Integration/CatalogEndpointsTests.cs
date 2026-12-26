using System.Net;
using System.Net.Http.Json;
using FisioMarca.Application.DTOs;
using FisioMarca.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración de los endpoints públicos del catálogo:
/// HTTP real -> controlador -> CatalogService -> EF Core -> SQL Server 2025.
/// </summary>
[Collection(ApiCollection.Name)]
public class CatalogEndpointsTests
{
    private readonly ApiFixture _fixture;

    public CatalogEndpointsTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task GetCategories_ReturnsSeededActiveCategories_OrderedByName()
    {
        using var client = _fixture.Factory.CreateClient();

        var response = await client.GetAsync("/api/categories");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var categories = await response.Content.ReadFromJsonAsync<List<CategoryItem>>();
        Assert.NotNull(categories);
        Assert.Equal(
            [
                "Masajes y Técnicas Manuales",
                "Neurología Funcional",
                "Prevención y Bienestar Integral",
                "Recuperación Muscular y Articular",
                "Recuperación Postquirúrgica"
            ],
            categories.Select(category => category.Name));
        Assert.All(categories, category => Assert.False(string.IsNullOrWhiteSpace(category.Description)));
    }

    [Fact]
    public async Task GetServices_ReturnsAllSeededServices_WithCategoryAndImage()
    {
        using var client = _fixture.Factory.CreateClient();

        var response = await client.GetAsync("/api/services");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var services = await response.Content.ReadFromJsonAsync<List<ServiceCatalogItem>>();
        Assert.NotNull(services);
        Assert.Equal(14, services.Count);
        Assert.Equal(14, services.Select(service => service.Name).Distinct().Count());
        Assert.All(services, service =>
        {
            Assert.True(service.Price > 0);
            Assert.False(string.IsNullOrWhiteSpace(service.CategoryName));
            Assert.StartsWith("/images/services/", service.ImageUrl);
        });
    }

    [Fact]
    public async Task GetServices_WithCategoryFilter_ReturnsOnlyServicesOfThatCategory()
    {
        using var client = _fixture.Factory.CreateClient();
        var categories = await client.GetFromJsonAsync<List<CategoryItem>>("/api/categories");
        var neurology = Assert.Single(categories!, category => category.Name == "Neurología Funcional");

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>(
            $"/api/services?categoryId={neurology.Id}");

        Assert.NotNull(services);
        Assert.Equal(2, services.Count);
        Assert.All(services, service => Assert.Equal("Neurología Funcional", service.CategoryName));
        Assert.Equal(["Parálisis facial", "Rehabilitación de ACV"], services.Select(service => service.Name));
    }

    [Fact]
    public async Task GetServices_WithSearch_MatchesNameDescriptionOrCategory()
    {
        using var client = _fixture.Factory.CreateClient();

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services?search=masaje");

        Assert.NotNull(services);
        // "Descarga muscular" y "Piedras calientes" coinciden por descripción/categoría;
        // los tres masajes restantes coinciden por nombre.
        Assert.Equal(
            new[]
            {
                "Descarga muscular",
                "Masaje descontracturante",
                "Masaje reductor",
                "Masaje relajante",
                "Piedras calientes"
            },
            services.Select(service => service.Name));
    }

    [Fact]
    public async Task GetServices_WithAccentedSearch_MatchesCategoryIgnoringCase()
    {
        using var client = _fixture.Factory.CreateClient();
        var search = Uri.EscapeDataString("neurología");

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>($"/api/services?search={search}");

        Assert.NotNull(services);
        Assert.Equal(2, services.Count);
        Assert.All(services, service => Assert.Equal("Neurología Funcional", service.CategoryName));
    }

    [Fact]
    public async Task GetServices_WithMaxPrice_ReturnsOnlyServicesUpToThatPrice()
    {
        using var client = _fixture.Factory.CreateClient();

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services?maxPrice=60");

        Assert.NotNull(services);
        Assert.Equal(3, services.Count);
        Assert.All(services, service => Assert.True(service.Price <= 60m));
        Assert.Contains(services, service => service.Name == "Descarga muscular");
        Assert.DoesNotContain(services, service => service.Name == "Piedras calientes");
    }

    [Fact]
    public async Task GetServices_WithCombinedFilters_AppliesAllOfThem()
    {
        using var client = _fixture.Factory.CreateClient();
        var categories = await client.GetFromJsonAsync<List<CategoryItem>>("/api/categories");
        var massages = Assert.Single(categories!, category => category.Name == "Masajes y Técnicas Manuales");

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>(
            $"/api/services?search=masaje&categoryId={massages.Id}&maxPrice=70");

        Assert.NotNull(services);
        // Quedan fuera "Masaje descontracturante" (S/ 80), "Masaje reductor" (S/ 90)
        // y "Piedras calientes" (S/ 95) por precio.
        Assert.Equal(
            ["Descarga muscular", "Masaje relajante"],
            services.Select(service => service.Name));
    }

    [Fact]
    public async Task GetServices_WithWildcardCharacter_SearchesItLiterally()
    {
        using var client = _fixture.Factory.CreateClient();

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services?search=%25");

        Assert.NotNull(services);
        Assert.Empty(services);
    }

    [Fact]
    public async Task GetServices_WithUnknownCategory_ReturnsEmptyList()
    {
        using var client = _fixture.Factory.CreateClient();

        var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services?categoryId=999999");

        Assert.NotNull(services);
        Assert.Empty(services);
    }

    [Fact]
    public async Task InactiveCategory_IsHiddenFromCatalogAlongWithItsServices()
    {
        using var client = _fixture.Factory.CreateClient();

        await SetCategoryActiveAsync("Prevención y Bienestar Integral", isActive: false);
        try
        {
            var categories = await client.GetFromJsonAsync<List<CategoryItem>>("/api/categories");
            var services = await client.GetFromJsonAsync<List<ServiceCatalogItem>>("/api/services");

            Assert.NotNull(categories);
            Assert.Equal(4, categories.Count);
            Assert.DoesNotContain(categories, category => category.Name == "Prevención y Bienestar Integral");

            Assert.NotNull(services);
            Assert.Equal(13, services.Count);
            Assert.DoesNotContain(services, service => service.Name == "Ventosas terapéuticas");
        }
        finally
        {
            await SetCategoryActiveAsync("Prevención y Bienestar Integral", isActive: true);
        }
    }

    [Fact]
    public async Task GetHealth_ReturnsOk()
    {
        using var client = _fixture.Factory.CreateClient();

        var response = await client.GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private async Task SetCategoryActiveAsync(string categoryName, bool isActive)
    {
        await using var scope = _fixture.Factory.Services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<FisioMarcaDbContext>();

        await dbContext.Categories
            .Where(category => category.Name == categoryName)
            .ExecuteUpdateAsync(setters => setters.SetProperty(category => category.IsActive, isActive));
    }
}
