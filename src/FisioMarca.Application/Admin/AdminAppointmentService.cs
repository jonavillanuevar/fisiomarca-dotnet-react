using System.Globalization;
using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;
using FisioMarca.Domain;

namespace FisioMarca.Application.Admin;

/// <summary>
/// Listado de citas del panel de administración con filtros por rango (Lima), estado,
/// cliente/servicio y servicio. También prepara los datos de los reportes PDF/Excel.
/// </summary>
public sealed class AdminAppointmentService
{
    private const int MaxRangeDays = 366;
    private const int MaxSearchLength = 100;
    private const string DateTimeFormat = "yyyy-MM-dd HH:mm";

    private readonly IAdminAppointmentRepository _repository;
    private readonly TimeProvider _timeProvider;
    private readonly TimeZoneInfo _timeZone;

    public AdminAppointmentService(
        IAdminAppointmentRepository repository,
        TimeProvider timeProvider,
        BookingOptions options)
    {
        _repository = repository;
        _timeProvider = timeProvider;
        _timeZone = ResolveTimeZone(options.TimeZoneId);
    }

    public async Task<BookingResult<AdminAppointmentListDto>> SearchAsync(
        string? from,
        string? to,
        string? status,
        string? search,
        int? serviceId,
        int? page,
        int? pageSize,
        CancellationToken cancellationToken = default)
    {
        if (!Pagination.TryNormalize(page, pageSize, out var normalizedPage, out var normalizedPageSize, out var pageError))
        {
            return BookingResult<AdminAppointmentListDto>.Fail(BookingError.Validation, pageError!);
        }

        var query = await ResolveQueryAsync(from, to, status, search, serviceId, cancellationToken);
        if (!query.Succeeded)
        {
            return BookingResult<AdminAppointmentListDto>.Fail(query.ErrorType, query.Error!);
        }

        var criteria = query.Value!.Criteria;
        var totalItems = await _repository.CountAsync(criteria, cancellationToken);
        var totalPages = Pagination.TotalPages(totalItems, normalizedPageSize);
        var effectivePage = Pagination.ClampPage(normalizedPage, totalPages);

        var records = totalItems == 0
            ? []
            : await _repository.SearchAsync(
                criteria,
                (effectivePage - 1) * normalizedPageSize,
                normalizedPageSize,
                cancellationToken);
        var nowUtc = _timeProvider.GetUtcNow().UtcDateTime;
        var appointments = records.Select(record => ToDto(record, nowUtc)).ToList();

        return BookingResult<AdminAppointmentListDto>.Ok(new AdminAppointmentListDto(
            query.Value.FromText,
            query.Value.ToText,
            appointments,
            effectivePage,
            normalizedPageSize,
            totalItems,
            totalPages));
    }

    public async Task<BookingResult<AdminAppointmentsExport>> GetExportAsync(
        string? from,
        string? to,
        string? status,
        string? search,
        int? serviceId,
        CancellationToken cancellationToken = default)
    {
        var query = await ResolveQueryAsync(from, to, status, search, serviceId, cancellationToken);
        if (!query.Succeeded)
        {
            return BookingResult<AdminAppointmentsExport>.Fail(query.ErrorType, query.Error!);
        }

        var records = await _repository.SearchAsync(query.Value!.Criteria, null, null, cancellationToken);
        var nowUtc = _timeProvider.GetUtcNow().UtcDateTime;
        var appointments = records.Select(record => ToDto(record, nowUtc)).ToList();

        var total = appointments.Count;
        var scheduled = appointments.Count(item => item.Status == nameof(AppointmentStatus.Programada));
        var attended = appointments.Count(item => item.Status == nameof(AppointmentStatus.Atendida));
        var cancelled = appointments.Count(item => item.Status == nameof(AppointmentStatus.Cancelada));
        var rate = total == 0
            ? 0m
            : Math.Round(cancelled * 100m / total, 2, MidpointRounding.AwayFromZero);
        var revenue = appointments
            .Where(item => item.Status == nameof(AppointmentStatus.Atendida))
            .Sum(item => item.ServicePrice);
        // "Cobrado" suma el dinero neto de órdenes con pago aprobado, una sola vez por orden
        // para no duplicar reservas de varios servicios. Ingresos (S/) sigue basado en Atendida.
        var collected = records
            .Where(record => record.PaymentReference is not null &&
                             record.PaymentStatus is PaymentStatus.Aprobado or PaymentStatus.ReembolsoParcial)
            .GroupBy(record => record.PaymentReference!)
            .Sum(group =>
            {
                var first = group.First();
                return Math.Max(0m, first.PaymentAmount - first.RefundedAmount);
            });

        var rows = appointments
            .Select(item => new AdminAppointmentExportRow(
                FormatLimaDate(item.StartUtc),
                $"{FormatLimaTime(item.StartUtc)} - {FormatLimaTime(item.EndUtc)}",
                item.ClientName,
                item.ClientEmail,
                item.ClientPhone ?? "-",
                item.ServiceName,
                item.Status,
                FormatSoles(item.ServicePrice),
                item.Notes ?? string.Empty))
            .ToList();

        var generatedAt = TimeZoneInfo.ConvertTimeFromUtc(
                DateTime.SpecifyKind(nowUtc, DateTimeKind.Utc),
                _timeZone)
            .ToString(DateTimeFormat, CultureInfo.InvariantCulture);

        return BookingResult<AdminAppointmentsExport>.Ok(new AdminAppointmentsExport(
            query.Value.FromText,
            query.Value.ToText,
            generatedAt,
            BuildFiltersSummary(query.Value, status, search, serviceId),
            total,
            scheduled,
            attended,
            cancelled,
            FormatPercent(rate),
            FormatSoles(revenue),
            FormatSoles(collected),
            rows));
    }

    private async Task<BookingResult<ResolvedQuery>> ResolveQueryAsync(
        string? from,
        string? to,
        string? status,
        string? search,
        int? serviceId,
        CancellationToken cancellationToken)
    {
        var nowUtc = _timeProvider.GetUtcNow().UtcDateTime;
        var todayLima = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(nowUtc, _timeZone));

        DateOnly fromDate;
        DateOnly toDate;

        if (string.IsNullOrWhiteSpace(from) && string.IsNullOrWhiteSpace(to))
        {
            fromDate = new DateOnly(todayLima.Year, todayLima.Month, 1);
            toDate = fromDate.AddMonths(1).AddDays(-1);
        }
        else if (!TryParseDate(from, out fromDate) || !TryParseDate(to, out toDate))
        {
            return BookingResult<ResolvedQuery>.Fail(
                BookingError.Validation,
                "El rango de fechas no es válido. Usa el formato yyyy-MM-dd.");
        }

        if (fromDate > toDate)
        {
            return BookingResult<ResolvedQuery>.Fail(
                BookingError.Validation,
                "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.");
        }

        if (toDate.DayNumber - fromDate.DayNumber > MaxRangeDays)
        {
            return BookingResult<ResolvedQuery>.Fail(
                BookingError.Validation,
                $"El rango no puede superar los {MaxRangeDays} días.");
        }

        AppointmentStatus? parsedStatus = null;
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!Enum.TryParse<AppointmentStatus>(status.Trim(), ignoreCase: true, out var statusValue))
            {
                return BookingResult<ResolvedQuery>.Fail(
                    BookingError.Validation,
                    "El estado debe ser Programada, Atendida, Cancelada o PendientePago.");
            }

            parsedStatus = statusValue;
        }

        var normalizedSearch = search?.Trim();
        if (normalizedSearch is not null && normalizedSearch.Length > MaxSearchLength)
        {
            return BookingResult<ResolvedQuery>.Fail(
                BookingError.Validation,
                $"La búsqueda no puede superar los {MaxSearchLength} caracteres.");
        }

        if (string.IsNullOrWhiteSpace(normalizedSearch))
        {
            normalizedSearch = null;
        }

        int? normalizedServiceId = serviceId is > 0 ? serviceId : null;
        if (serviceId is <= 0)
        {
            return BookingResult<ResolvedQuery>.Fail(BookingError.Validation, "El servicio seleccionado no es válido.");
        }

        var startUtc = ToUtc(fromDate, TimeOnly.MinValue);
        var endUtc = ToUtc(toDate.AddDays(1), TimeOnly.MinValue);

        var criteria = new AdminAppointmentCriteria(
            startUtc,
            endUtc,
            parsedStatus,
            normalizedSearch,
            normalizedServiceId);

        var fromText = fromDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var toText = toDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        return BookingResult<ResolvedQuery>.Ok(new ResolvedQuery(fromText, toText, criteria));
    }

    private AdminAppointmentDto ToDto(AdminAppointmentRecord record, DateTime nowUtc)
    {
        var startUtc = DateTime.SpecifyKind(record.StartUtc, DateTimeKind.Utc);
        var isScheduled = record.Status == AppointmentStatus.Programada;
        var isPendingPayment = record.Status == AppointmentStatus.PendientePago;

        return new AdminAppointmentDto(
            record.Id,
            record.ClientId,
            record.ClientName,
            record.ClientEmail,
            record.ClientPhone,
            record.ServiceId,
            record.ServiceName,
            record.ServicePrice,
            startUtc,
            DateTime.SpecifyKind(record.EndUtc, DateTimeKind.Utc),
            record.Status.ToString(),
            record.Notes,
            DateTime.SpecifyKind(record.CreatedAtUtc, DateTimeKind.Utc),
            CanCancel: isScheduled || isPendingPayment,
            CanReschedule: isScheduled,
            CanAttend: isScheduled && startUtc <= nowUtc,
            PaymentReference: record.PaymentReference,
            PaymentStatus: record.PaymentStatus?.ToString(),
            RefundedAmount: record.RefundedAmount);
    }

    private string BuildFiltersSummary(
        ResolvedQuery query,
        string? status,
        string? search,
        int? serviceId)
    {
        var parts = new List<string>
        {
            $"Rango: {query.FromText} al {query.ToText} (hora de Lima)",
            string.IsNullOrWhiteSpace(status)
                ? "Estado: todos"
                : $"Estado: {status.Trim()}",
            serviceId is > 0 ? $"Servicio ID: {serviceId}" : "Servicio: todos"
        };

        var trimmedSearch = search?.Trim();
        if (!string.IsNullOrWhiteSpace(trimmedSearch))
        {
            parts.Add($"Búsqueda: \"{trimmedSearch}\"");
        }

        return string.Join(" · ", parts);
    }

    private string FormatLimaDate(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), _timeZone)
            .ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);

    private string FormatLimaTime(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), _timeZone)
            .ToString("HH:mm", CultureInfo.InvariantCulture);

    private static string FormatSoles(decimal amount) =>
        $"S/ {amount.ToString("0.##", CultureInfo.InvariantCulture)}";

    private static string FormatPercent(decimal value) =>
        $"{value.ToString("0.##", CultureInfo.InvariantCulture)} %";

    private DateTime ToUtc(DateOnly date, TimeOnly time)
    {
        var local = DateTime.SpecifyKind(date.ToDateTime(time), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, _timeZone);
    }

    private static TimeZoneInfo ResolveTimeZone(string timeZoneId)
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

    private static bool TryParseDate(string? value, out DateOnly date)
    {
        return DateOnly.TryParseExact(
            value?.Trim(),
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }

    private sealed record ResolvedQuery(string FromText, string ToText, AdminAppointmentCriteria Criteria);
}
