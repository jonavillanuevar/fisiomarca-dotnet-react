using FisioMarca.Application.Accounts;
using Microsoft.Extensions.Logging;

namespace FisioMarca.Infrastructure.Email;

/// <summary>
/// Remitente falso para desarrollo y tests: registra el correo en el log en lugar de enviarlo.
/// El enlace de recuperación queda visible en la consola para poder probar el flujo en local.
/// </summary>
public sealed class LoggingEmailSender : IEmailSender
{
    private readonly ILogger<LoggingEmailSender> _logger;

    public LoggingEmailSender(ILogger<LoggingEmailSender> logger)
    {
        _logger = logger;
    }

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        _logger.LogInformation(
            "Correo simulado para {ToEmail} — {Subject}\n{TextBody}",
            message.ToEmail,
            message.Subject,
            message.TextBody);

        return Task.CompletedTask;
    }
}
