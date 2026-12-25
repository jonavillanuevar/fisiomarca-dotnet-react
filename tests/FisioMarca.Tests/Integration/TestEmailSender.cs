using FisioMarca.Application.Accounts;

namespace FisioMarca.Tests.Integration;

/// <summary>Captura los correos enviados durante los tests de integración en lugar de usar SMTP.</summary>
public sealed class TestEmailSender : IEmailSender
{
    private readonly List<EmailMessage> _messages = [];
    private readonly object _gate = new();

    public IReadOnlyList<EmailMessage> Messages
    {
        get
        {
            lock (_gate)
            {
                return _messages.ToList();
            }
        }
    }

    public EmailMessage? LastMessage
    {
        get
        {
            lock (_gate)
            {
                return _messages.LastOrDefault();
            }
        }
    }

    public void Clear()
    {
        lock (_gate)
        {
            _messages.Clear();
        }
    }

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        lock (_gate)
        {
            _messages.Add(message);
        }

        return Task.CompletedTask;
    }
}
