namespace FisioMarca.Infrastructure.Identity;

/// <summary>Configuración de firma y validación del JWT. La clave va en user-secrets o variables de entorno.</summary>
public sealed class JwtOptions
{
    public string Issuer { get; init; } = "FisioMarca";

    public string Audience { get; init; } = "FisioMarca";

    public string SigningKey { get; init; } = string.Empty;
}
