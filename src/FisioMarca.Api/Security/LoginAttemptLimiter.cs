using System.Collections.Concurrent;

namespace FisioMarca.Api.Security;

/// <summary>
/// Limitador en memoria para el login: máximo 5 intentos fallidos por minuto para la misma
/// combinación IP + correo. Un login correcto limpia el contador.
/// </summary>
public sealed class LoginAttemptLimiter
{
    public const int MaxFailedAttempts = 5;

    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);

    private readonly ConcurrentDictionary<string, Queue<DateTime>> _failures = new();
    private readonly TimeProvider _timeProvider;

    public LoginAttemptLimiter(TimeProvider timeProvider)
    {
        _timeProvider = timeProvider;
    }

    public static string BuildKey(HttpContext context, string normalizedEmail)
    {
        var ipAddress = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return $"{ipAddress}|{normalizedEmail}";
    }

    public bool IsBlocked(string key, out TimeSpan retryAfter)
    {
        var now = UtcNow;
        retryAfter = TimeSpan.Zero;

        if (!_failures.TryGetValue(key, out var attempts))
        {
            return false;
        }

        lock (attempts)
        {
            Prune(attempts, now);
            if (attempts.Count < MaxFailedAttempts)
            {
                return false;
            }

            retryAfter = attempts.Peek().Add(Window) - now;
            if (retryAfter < TimeSpan.Zero)
            {
                retryAfter = TimeSpan.Zero;
            }

            return true;
        }
    }

    public void RecordFailure(string key)
    {
        var now = UtcNow;
        var attempts = _failures.GetOrAdd(key, _ => new Queue<DateTime>());

        lock (attempts)
        {
            Prune(attempts, now);
            attempts.Enqueue(now);
        }

        CleanupIfNeeded(now);
    }

    public void Reset(string key)
    {
        _failures.TryRemove(key, out _);
    }

    private DateTime UtcNow => _timeProvider.GetUtcNow().UtcDateTime;

    private static void Prune(Queue<DateTime> attempts, DateTime now)
    {
        while (attempts.Count > 0 && attempts.Peek() <= now - Window)
        {
            attempts.Dequeue();
        }
    }

    private void CleanupIfNeeded(DateTime now)
    {
        if (_failures.Count <= 1000)
        {
            return;
        }

        foreach (var entry in _failures)
        {
            lock (entry.Value)
            {
                Prune(entry.Value, now);
                if (entry.Value.Count == 0)
                {
                    _failures.TryRemove(entry.Key, out _);
                }
            }
        }
    }
}
