namespace FisioMarca.Infrastructure.Email;

/// <summary>Configuración SMTP tomada de variables de entorno en despliegue.</summary>
public sealed class SmtpOptions
{
    public string Host { get; init; } = string.Empty;

    public int Port { get; init; } = 587;

    public string User { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;

    public string FromEmail { get; init; } = "no-reply@temple.local";

    public string FromName { get; init; } = "Temple";

    public bool EnableSsl { get; init; } = true;
}
