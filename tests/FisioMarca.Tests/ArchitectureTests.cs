using System.Reflection;

namespace FisioMarca.Tests;

/// <summary>
/// Comprueba que las dependencias entre capas respeten Clean Architecture:
/// las capas internas nunca deben referenciar a las externas.
/// </summary>
public class ArchitectureTests
{
    [Theory]
    [InlineData("FisioMarca.Domain", "FisioMarca.Application")]
    [InlineData("FisioMarca.Domain", "FisioMarca.Infrastructure")]
    [InlineData("FisioMarca.Domain", "FisioMarca.Api")]
    [InlineData("FisioMarca.Application", "FisioMarca.Infrastructure")]
    [InlineData("FisioMarca.Application", "FisioMarca.Api")]
    [InlineData("FisioMarca.Infrastructure", "FisioMarca.Api")]
    public void InnerLayer_ShouldNotReference_OuterLayer(string innerLayer, string outerLayer)
    {
        var references = Assembly.Load(innerLayer)
            .GetReferencedAssemblies()
            .Select(reference => reference.Name);

        Assert.DoesNotContain(outerLayer, references);
    }
}
