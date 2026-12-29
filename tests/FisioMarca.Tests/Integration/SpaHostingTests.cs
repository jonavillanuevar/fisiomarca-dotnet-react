using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace FisioMarca.Tests.Integration;

/// <summary>
/// Tests de integración de la SPA servida por la propia API (modo MonsterASP): cuando la
/// publicación incluye wwwroot/index.html, la API sirve React, resuelve las rutas del
/// frontend con index.html y mantiene intactas las rutas /api.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class SpaHostingTests
{
    private readonly ApiFixture _fixture;

    public SpaHostingTests(ApiFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Con_wwwroot_publicado_sirve_la_spa_las_rutas_del_frontend_y_reserva_404_en_api()
    {
        var webRoot = Path.Combine(Path.GetTempPath(), "fisiomarca-spa-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(Path.Combine(webRoot, "assets"));
        await File.WriteAllTextAsync(
            Path.Combine(webRoot, "index.html"),
            "<!doctype html><html><body><div id=\"root\">FisioMarca SPA</div></body></html>");
        await File.WriteAllTextAsync(
            Path.Combine(webRoot, "assets", "app-abc123.js"),
            "console.log('spa');");

        try
        {
            await using var factory = _fixture.CreateFactory(webRoot: webRoot);
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });

            // Portada: la sirve el archivo index.html con cabeceras de seguridad y sin caché.
            var home = await client.GetAsync("/");
            Assert.Equal(HttpStatusCode.OK, home.StatusCode);
            Assert.Equal("text/html", home.Content.Headers.ContentType?.MediaType);
            Assert.Contains("FisioMarca SPA", await home.Content.ReadAsStringAsync());
            Assert.Contains("no-cache", RawHeader(home, "Cache-Control"));
            Assert.Contains("nosniff", RawHeader(home, "X-Content-Type-Options"));
            Assert.Contains("DENY", RawHeader(home, "X-Frame-Options"));
            Assert.Contains("default-src 'self'", RawHeader(home, "Content-Security-Policy"));

            // Ruta del frontend (React Router): el servidor devuelve index.html.
            var clientRoute = await client.GetAsync("/servicios?q=masaje");
            Assert.Equal(HttpStatusCode.OK, clientRoute.StatusCode);
            Assert.Equal("text/html", clientRoute.Content.Headers.ContentType?.MediaType);
            Assert.Contains("FisioMarca SPA", await clientRoute.Content.ReadAsStringAsync());
            Assert.Contains("no-cache", RawHeader(clientRoute, "Cache-Control"));

            // Assets con hash de Vite: caché inmutable de un año.
            var asset = await client.GetAsync("/assets/app-abc123.js");
            Assert.Equal(HttpStatusCode.OK, asset.StatusCode);
            Assert.Equal("console.log('spa');", await asset.Content.ReadAsStringAsync());
            Assert.Contains("max-age=31536000", RawHeader(asset, "Cache-Control"));
            Assert.Contains("immutable", RawHeader(asset, "Cache-Control"));

            // La API sigue respondiendo igual y las rutas /api desconocidas no caen en index.html.
            var health = await client.GetAsync("/api/health");
            Assert.Equal(HttpStatusCode.OK, health.StatusCode);
            Assert.Equal("application/json", health.Content.Headers.ContentType?.MediaType);

            var unknownApi = await client.GetAsync("/api/ruta-que-no-existe");
            Assert.Equal(HttpStatusCode.NotFound, unknownApi.StatusCode);
            Assert.DoesNotContain("FisioMarca SPA", await unknownApi.Content.ReadAsStringAsync());
        }
        finally
        {
            Directory.Delete(webRoot, recursive: true);
        }
    }

    [Fact]
    public async Task Sin_wwwroot_la_api_no_sirve_la_spa()
    {
        using var client = _fixture.Factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        var response = await client.GetAsync("/servicios");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private static string RawHeader(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) ? string.Join(", ", values) : string.Empty;
}
