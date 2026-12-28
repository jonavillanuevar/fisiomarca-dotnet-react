using System.Globalization;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Admin;

/// <summary>
/// Caso de uso del dashboard de administración: indicadores por rango (en hora de Lima),
/// Ingresos (S/) de citas Atendida, Cobrado (S/) de pagos aprobados netos de devoluciones,
/// reservas por día, top de servicios, próximas 24 horas y calendario mensual.
/// Todas las fechas de entrada/salida son yyyy-MM-dd en Lima.
/// </summary>
public sealed class DashboardService
{
    private const int MaxRangeDays = 366;
    private const int DefaultTopServices = 5;

    private readonly IDashboardRepository _repository;
    private readonly TimeProvider _timeProvider;
    private readonly TimeZoneInfo _timeZone;

    public DashboardService(
        IDashboardRepository repository,
        TimeProvider timeProvider,
        BookingOptions options)
    {
        _repository = repository;
        _timeProvider = timeProvider;
        _timeZone = ResolveTimeZone(options.TimeZoneId);
    }

    public async Task<BookingResult<DashboardDto>> GetDashboardAsync(
        string? from,
        string? to,
        string? month,
        CancellationToken cancellationToken = default)
    {
        var nowUtc = _timeProvider.GetUtcNow().UtcDateTime;
        var todayLima = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(nowUtc, _timeZone));

        DateOnly fromDate;
        DateOnly toDate;

        if (string.IsNullOrWhiteSpace(from) && string.IsNullOrWhiteSpace(to))
        {
            fromDate = todayLima;
            toDate = todayLima;
        }
        else if (!TryParseDate(from, out fromDate) || !TryParseDate(to, out toDate))
        {
            return BookingResult<DashboardDto>.Fail(
                BookingError.Validation,
                "El rango de fechas no es válido. Usa el formato yyyy-MM-dd.");
        }

        if (fromDate > toDate)
        {
            return BookingResult<DashboardDto>.Fail(
                BookingError.Validation,
                "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.");
        }

        if (toDate.DayNumber - fromDate.DayNumber > MaxRangeDays)
        {
            return BookingResult<DashboardDto>.Fail(
                BookingError.Validation,
                $"El rango no puede superar los {MaxRangeDays} días.");
        }

        DateOnly monthStart;
        if (string.IsNullOrWhiteSpace(month))
        {
            monthStart = new DateOnly(fromDate.Year, fromDate.Month, 1);
        }
        else if (!TryParseMonth(month, out monthStart))
        {
            return BookingResult<DashboardDto>.Fail(
                BookingError.Validation,
                "El mes debe tener el formato yyyy-MM.");
        }

        var rangeStartUtc = ToUtc(fromDate, TimeOnly.MinValue);
        var rangeEndUtc = ToUtc(toDate.AddDays(1), TimeOnly.MinValue);
        var monthEnd = monthStart.AddMonths(1);
        var monthStartUtc = ToUtc(monthStart, TimeOnly.MinValue);
        var monthEndUtc = ToUtc(monthEnd, TimeOnly.MinValue);

        var appointments = await _repository.GetByRangeAsync(rangeStartUtc, rangeEndUtc, cancellationToken);
        var agenda = await _repository.GetAgendaAsync(monthStartUtc, monthEndUtc, cancellationToken);
        var upcoming = await _repository.GetUpcomingAsync(nowUtc, nowUtc.AddHours(24), cancellationToken);

        var summary = BuildSummary(appointments);
        var bookingsByDay = BuildDays(appointments);
        var topServices = BuildTopServices(appointments);
        var calendar = BuildAgendaDays(agenda);
        var calendarEvents = agenda
            .Select(item => new DashboardCalendarEventDto(
                item.Id,
                item.ServiceName,
                item.ClientName,
                item.ClientPhone,
                item.ServicePrice,
                DateTime.SpecifyKind(item.StartUtc, DateTimeKind.Utc),
                DateTime.SpecifyKind(item.EndUtc, DateTimeKind.Utc),
                item.Status.ToString(),
                item.Notes))
            .ToList();
        var upcomingDtos = upcoming
            .Select(item => new DashboardUpcomingAppointmentDto(
                item.Id,
                item.ServiceName,
                item.ServicePrice,
                DateTime.SpecifyKind(item.StartUtc, DateTimeKind.Utc),
                DateTime.SpecifyKind(item.EndUtc, DateTimeKind.Utc),
                item.Status.ToString(),
                item.ClientName,
                item.ClientPhone))
            .ToList();

        return BookingResult<DashboardDto>.Ok(new DashboardDto(
            FormatDate(fromDate),
            FormatDate(toDate),
            monthStart.ToString("yyyy-MM", CultureInfo.InvariantCulture),
            summary,
            bookingsByDay,
            topServices,
            upcomingDtos,
            calendar,
            calendarEvents));
    }

    private List<DashboardDayDto> BuildAgendaDays(IReadOnlyList<DashboardAgendaRecord> agenda)
    {
        return agenda
            .GroupBy(item => LimaDate(item.StartUtc))
            .OrderBy(group => group.Key)
            .Select(group => new DashboardDayDto(
                FormatDate(group.Key),
                group.Count(),
                group.Count(item => item.Status == AppointmentStatus.Programada),
                group.Count(item => item.Status == AppointmentStatus.Atendida),
                group.Count(item => item.Status == AppointmentStatus.Cancelada)))
            .ToList();
    }

    private static DashboardSummaryDto BuildSummary(IReadOnlyList<Appointment> appointments)
    {
        var total = appointments.Count;
        var scheduled = appointments.Count(appointment => appointment.Status == AppointmentStatus.Programada);
        var attended = appointments.Count(appointment => appointment.Status == AppointmentStatus.Atendida);
        var cancelled = appointments.Count(appointment => appointment.Status == AppointmentStatus.Cancelada);
        var cancellationRate = total == 0
            ? 0m
            : Math.Round(cancelled * 100m / total, 2, MidpointRounding.AwayFromZero);
        // RN-IND-02: solo las citas Atendida del rango suman Ingresos (S/).
        var revenue = appointments
            .Where(appointment => appointment.Status == AppointmentStatus.Atendida)
            .Sum(appointment => appointment.ServicePrice);

        // Cobrado: dinero neto de pagos aprobados en el rango (aprobado menos devoluciones).
        // Se cuenta una vez por orden para no duplicar reservas de varios servicios.
        var collected = appointments
            .Where(appointment => appointment.PaymentOrder is not null &&
                                  appointment.PaymentOrder.HasApprovedPayment)
            .Select(appointment => appointment.PaymentOrder!)
            .GroupBy(OrderKey)
            .Sum(group => Math.Max(0m, group.First().Amount - group.First().RefundedAmount));

        return new DashboardSummaryDto(total, scheduled, attended, cancelled, cancellationRate, revenue, collected);
    }

    private static string OrderKey(PaymentOrder order) =>
        order.Id > 0
            ? $"id:{order.Id}"
            : $"ref:{order.Reference}:{System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(order)}";

    private List<DashboardTopServiceDto> BuildTopServices(IReadOnlyList<Appointment> appointments)
    {
        return appointments
            .GroupBy(appointment => new { appointment.ServiceId, appointment.ServiceName })
            .Select(group => new DashboardTopServiceDto(
                group.Key.ServiceId,
                group.Key.ServiceName,
                group.Count(),
                group.Count(appointment => appointment.Status == AppointmentStatus.Atendida),
                group
                    .Where(appointment => appointment.Status == AppointmentStatus.Atendida)
                    .Sum(appointment => appointment.ServicePrice)))
            .OrderByDescending(item => item.Total)
            .ThenByDescending(item => item.Revenue)
            .ThenBy(item => item.ServiceName, StringComparer.OrdinalIgnoreCase)
            .Take(DefaultTopServices)
            .ToList();
    }

    private List<DashboardDayDto> BuildDays(IReadOnlyList<Appointment> appointments)
    {
        return appointments
            .GroupBy(appointment => LimaDate(appointment.StartUtc))
            .OrderBy(group => group.Key)
            .Select(group => new DashboardDayDto(
                FormatDate(group.Key),
                group.Count(),
                group.Count(appointment => appointment.Status == AppointmentStatus.Programada),
                group.Count(appointment => appointment.Status == AppointmentStatus.Atendida),
                group.Count(appointment => appointment.Status == AppointmentStatus.Cancelada)))
            .ToList();
    }

    private DateOnly LimaDate(DateTime utc)
    {
        var normalized = DateTime.SpecifyKind(utc, DateTimeKind.Utc);
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(normalized, _timeZone));
    }

    private DateTime ToUtc(DateOnly date, TimeOnly time)
    {
        var local = DateTime.SpecifyKind(date.ToDateTime(time), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, _timeZone);
    }

    private TimeZoneInfo ResolveTimeZone(string timeZoneId)
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Lima");
        }
    }

    private static string FormatDate(DateOnly date) =>
        date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static bool TryParseDate(string? value, out DateOnly date)
    {
        return DateOnly.TryParseExact(
            value?.Trim(),
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }

    private static bool TryParseMonth(string? value, out DateOnly monthStart)
    {
        monthStart = default;
        var trimmed = value?.Trim();
        if (trimmed is null || trimmed.Length != 7)
        {
            return false;
        }

        return DateOnly.TryParseExact(
            $"{trimmed}-01",
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out monthStart);
    }
}
