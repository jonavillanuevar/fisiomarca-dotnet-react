namespace FisioMarca.Domain;

/// <summary>
/// Reglas fijas de la agenda de la clínica en la v2.
/// Se definen una sola vez aquí para que las usen los casos de uso y los tests.
/// </summary>
public static class BookingRules
{
    /// <summary>Duración fija de cada cita, en minutos.</summary>
    public const int AppointmentDurationMinutes = 45;

    /// <summary>Cada cuántos minutos se ofrece una posible hora de inicio.</summary>
    public const int SlotStepMinutes = 30;

    /// <summary>Una sola agenda: como máximo una cita simultánea.</summary>
    public const int MaxSimultaneousAppointments = 1;

    /// <summary>Antelación mínima para que un cliente cancele o reprograme.</summary>
    public const int CancellationNoticeHours = 24;

    public static readonly TimeSpan MorningStart = new(7, 0, 0);
    public static readonly TimeSpan MorningEnd = new(12, 0, 0);
    public static readonly TimeSpan AfternoonStart = new(14, 0, 0);
    public static readonly TimeSpan AfternoonEnd = new(19, 0, 0);
}
