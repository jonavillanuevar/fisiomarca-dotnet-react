namespace FisioMarca.Application.Bookings;

public enum BookingError
{
    None,
    Validation,
    NotFound,
    Conflict,
    Unauthorized,
    Payment
}

public sealed record BookingResult<T>(bool Succeeded, T? Value, string? Error, BookingError ErrorType)
{
    public static BookingResult<T> Ok(T value) => new(true, value, null, BookingError.None);

    public static BookingResult<T> Fail(BookingError errorType, string error) =>
        new(false, default, error, errorType);
}

/// <summary>Opciones de agenda: zona horaria configurable (por defecto America/Lima).</summary>
public sealed class BookingOptions
{
    public string TimeZoneId { get; init; } = "America/Lima";
}

public sealed record CreateAppointmentCommand(
    IReadOnlyList<int> ServiceIds,
    string Date,
    string StartTime,
    string? Notes,
    string? PayerEmail = null);

public sealed record RescheduleAppointmentCommand(
    string Date,
    string StartTime,
    int? ServiceId);
