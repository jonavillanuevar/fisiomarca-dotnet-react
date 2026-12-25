using System.Net;
using System.Net.Mail;
using FisioMarca.Application.Accounts;
using Microsoft.Extensions.Logging;

namespace FisioMarca.Infrastructure.Email;

/// <summary>Envío real por SMTP cuando hay configuración (por ejemplo, Brevo o Gmail con contraseña de aplicación).</summary>
public sealed class SmtpEmailSender : IEmailSender
{
    private readonly SmtpOptions _options;
    private readonly ILogger<SmtpEmailSender> _logger;

    public SmtpEmailSender(SmtpOptions options, ILogger<SmtpEmailSender> logger)
    {
        _options = options;
        _logger = logger;
    }

    public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        try
        {
            using var mail = new MailMessage
            {
                From = new MailAddress(_options.FromEmail, _options.FromName),
                Subject = message.Subject,
                Body = message.HtmlBody,
                IsBodyHtml = true
            };
            mail.To.Add(new MailAddress(message.ToEmail, message.ToName));

            using var client = new SmtpClient(_options.Host, _options.Port)
            {
                EnableSsl = _options.EnableSsl,
                Credentials = string.IsNullOrWhiteSpace(_options.User)
                    ? CredentialCache.DefaultNetworkCredentials
                    : new NetworkCredential(_options.User, _options.Password)
            };

            await client.SendMailAsync(mail, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // La respuesta al solicitante debe seguir siendo genérica; el fallo queda registrado.
            _logger.LogError(exception, "No se pudo enviar el correo a {ToEmail}.", message.ToEmail);
        }
    }
}
