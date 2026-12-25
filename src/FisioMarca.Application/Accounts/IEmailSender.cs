namespace FisioMarca.Application.Accounts;

public sealed record EmailMessage(string ToEmail, string ToName, string Subject, string HtmlBody, string TextBody);

/// <summary>
/// Envío de correo transaccional. En desarrollo/tests se implementa con un logger o captura en memoria;
/// en despliegue, con SMTP configurado por variables de entorno.
/// </summary>
public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
}
