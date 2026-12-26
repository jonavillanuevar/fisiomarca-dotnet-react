namespace FisioMarca.Domain;

/// <summary>
/// Reglas fijas de la agenda de la clínica.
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

    /// <summary>Máximo de servicios que se pueden reservar juntos en una cita (3 × 45 min = 135 min).</summary>
    public const int MaxServicesPerBooking = 3;

    /// <summary>Antelación mínima para que un cliente cancele o reprograme.</summary>
    public const int CancellationNoticeHours = 24;

    public static readonly TimeSpan MorningStart = new(7, 0, 0);
    public static readonly TimeSpan MorningEnd = new(12, 0, 0);
    public static readonly TimeSpan AfternoonStart = new(14, 0, 0);
    public static readonly TimeSpan AfternoonEnd = new(19, 0, 0);

    /// <summary>
    /// Horas de inicio candidatas: cada 30 minutos. En la mañana la última es 11:00
    /// y en la tarde 18:00 (una cita de 45 minutos debe terminar antes del receso o cierre).
    /// </summary>
    public static IReadOnlyList<TimeOnly> GetCandidateStartTimes()
    {
        var times = new List<TimeOnly>();

        for (var time = new TimeOnly(7, 0); time <= new TimeOnly(11, 0); time = time.AddMinutes(SlotStepMinutes))
        {
            times.Add(time);
        }

        for (var time = new TimeOnly(14, 0); time <= new TimeOnly(18, 0); time = time.AddMinutes(SlotStepMinutes))
        {
            times.Add(time);
        }

        return times;
    }

    /// <summary>
    /// Indica si una reserva de <paramref name="appointmentCount"/> citas consecutivas que empieza
    /// a la hora indicada cabe completa en el bloque de mañana o de tarde, sin cruzar el receso.
    /// </summary>
    public static bool FitsInBlock(TimeOnly start, int appointmentCount)
    {
        if (appointmentCount <= 0)
        {
            return false;
        }

        var startMinutes = start.Hour * 60 + start.Minute;
        var endMinutes = startMinutes + appointmentCount * AppointmentDurationMinutes;

        var inMorning = startMinutes >= 7 * 60 && endMinutes <= 12 * 60;
        var inAfternoon = startMinutes >= 14 * 60 && endMinutes <= 19 * 60;

        return inMorning || inAfternoon;
    }

    /// <summary>Solo se atiende de lunes a viernes.</summary>
    public static bool IsWeekday(DateOnly date)
    {
        return date.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday);
    }

    public static int TotalDurationMinutes(int appointmentCount)
    {
        return appointmentCount * AppointmentDurationMinutes;
    }

    /// <summary>Un cliente puede cancelar o reprogramar si faltan 24 horas o más para el inicio.</summary>
    public static bool MeetsClientNotice(DateTime startUtc, DateTime nowUtc)
    {
        return startUtc - nowUtc >= TimeSpan.FromHours(CancellationNoticeHours);
    }
}
