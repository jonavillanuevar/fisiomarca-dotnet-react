using System.Globalization;
using FisioMarca.Application.DTOs;
using FisioMarca.Application.Payments;
using FisioMarca.Domain;
using FisioMarca.Domain.Entities;

namespace FisioMarca.Application.Bookings;

/// <summary>
/// Casos de uso de la agenda del cliente: disponibilidad, creación de reservas simples o
/// múltiples (citas consecutivas), listado de "Mis reservas", cancelación, reprogramación
/// y marcado como atendida. Crear una reserva deja las citas como PendientePago reteniendo
/// la franja 15 minutos mientras se paga en línea; cancelar aplica la política de reembolso.
/// Todas las reglas de tiempo se evalúan en la zona horaria de Lima.
/// </summary>
public sealed class AppointmentService
{
    private const int MaxNotesLength = 500;
    private const string MaxServicesMessage = "Solo puedes reservar hasta 3 servicios por cita.";
    private const string PaymentStartErrorMessage = "No se pudo iniciar el pago en línea. Intenta nuevamente en unos minutos.";
    private const string RefundErrorMessage = "No se pudo procesar el reembolso en línea. Intenta nuevamente en unos minutos.";
    private readonly IAppointmentRepository _repository;
    private readonly PaymentService _payments;
    private readonly TimeProvider _timeProvider;
    private readonly TimeZoneInfo _timeZone;

    public AppointmentService(
        IAppointmentRepository repository,
        PaymentService payments,
        TimeProvider timeProvider,
        BookingOptions options)
    {
        _repository = repository;
        _payments = payments;
        _timeProvider = timeProvider;
        _timeZone = ResolveTimeZone(options.TimeZoneId);
    }

    public async Task<BookingResult<AvailabilityDto>> GetAvailabilityAsync(
        DateOnly date,
        IReadOnlyList<int> serviceIds,
        int? excludeAppointmentId = null,
        CancellationToken cancellationToken = default)
    {
        var ids = NormalizeServiceIds(serviceIds);
        if (ids.Count == 0)
        {
            return BookingResult<AvailabilityDto>.Fail(
                BookingError.Validation,
                "Selecciona al menos un servicio para consultar la disponibilidad.");
        }

        if (ids.Count > BookingRules.MaxServicesPerBooking)
        {
            return BookingResult<AvailabilityDto>.Fail(
                BookingError.Validation,
                MaxServicesMessage);
        }

        var services = await _repository.GetActiveServicesAsync(ids, cancellationToken);
        if (services.Count != ids.Count)
        {
            return BookingResult<AvailabilityDto>.Fail(
                BookingError.Validation,
                "Uno de los servicios seleccionados ya no está disponible.");
        }

        var dateText = FormatDate(date);
        var closed = await GetClosedInfoAsync(date, cancellationToken);
        var count = ids.Count;
        var totalDuration = BookingRules.TotalDurationMinutes(count);

        if (!closed.IsOpen)
        {
            return BookingResult<AvailabilityDto>.Ok(new AvailabilityDto(
                dateText,
                false,
                closed.Reason,
                closed.Message,
                count,
                totalDuration,
                []));
        }

        var nowUtc = NowUtc;
        var occupied = await GetOccupiedForDateAsync(date, excludeAppointmentId, nowUtc, cancellationToken);
        var slots = new List<AvailabilitySlotDto>();

        foreach (var start in BookingRules.GetCandidateStartTimes())
        {
            var end = start.AddMinutes(totalDuration);
            var state = "available";

            if (!BookingRules.FitsInBlock(start, count))
            {
                state = "outside";
            }
            else
            {
                var startUtc = ToUtc(date, start);
                var endUtc = startUtc.AddMinutes(totalDuration);

                if (startUtc <= nowUtc)
                {
                    state = "past";
                }
                else if (HasOverlap(occupied, startUtc, endUtc))
                {
                    state = "occupied";
                }
            }

            slots.Add(new AvailabilitySlotDto(
                start.ToString("HH:mm", CultureInfo.InvariantCulture),
                end.ToString("HH:mm", CultureInfo.InvariantCulture),
                state,
                state == "available"));
        }

        return BookingResult<AvailabilityDto>.Ok(new AvailabilityDto(
            dateText,
            true,
            null,
            null,
            count,
            totalDuration,
            slots));
    }

    public async Task<BookingResult<BookingResultDto>> CreateAsync(
        string userId,
        CreateAppointmentCommand command,
        CancellationToken cancellationToken = default)
    {
        var ids = NormalizeServiceIds(command.ServiceIds);
        if (ids.Count == 0)
        {
            return BookingResult<BookingResultDto>.Fail(
                BookingError.Validation,
                "Agrega al menos un servicio antes de reservar.");
        }

        if (ids.Count > BookingRules.MaxServicesPerBooking)
        {
            return BookingResult<BookingResultDto>.Fail(
                BookingError.Validation,
                MaxServicesMessage);
        }

        if (string.IsNullOrWhiteSpace(userId))
        {
            return BookingResult<BookingResultDto>.Fail(BookingError.Unauthorized, "Inicia sesión para reservar.");
        }

        if (!TryParseDate(command.Date, out var date) || !TryParseTime(command.StartTime, out var start))
        {
            return BookingResult<BookingResultDto>.Fail(BookingError.Validation, "La fecha o la hora no son válidas.");
        }

        var notes = NormalizeNotes(command.Notes);
        if (notes is not null && notes.Length > MaxNotesLength)
        {
            return BookingResult<BookingResultDto>.Fail(
                BookingError.Validation,
                $"Las notas no pueden superar los {MaxNotesLength} caracteres.");
        }

        var closed = await GetClosedInfoAsync(date, cancellationToken);
        if (!closed.IsOpen)
        {
            return BookingResult<BookingResultDto>.Fail(BookingError.Validation, closed.Message!);
        }

        if (!BookingRules.FitsInBlock(start, ids.Count))
        {
            // CA-RES-02: si la reserva múltiple no cabe completa en el bloque, no se crea nada y se responde 409.
            return BookingResult<BookingResultDto>.Fail(
                BookingError.Conflict,
                "La hora seleccionada no tiene espacio suficiente dentro del horario de atención.");
        }

        var startUtc = ToUtc(date, start);
        if (startUtc <= NowUtc)
        {
            return BookingResult<BookingResultDto>.Fail(
                BookingError.Validation,
                "No se puede reservar en una hora que ya pasó.");
        }

        return await _repository.WithExclusiveBookingLockAsync(async lockToken =>
        {
            var services = await _repository.GetActiveServicesAsync(ids, lockToken);
            if (services.Count != ids.Count)
            {
                return BookingResult<BookingResultDto>.Fail(
                    BookingError.Validation,
                    "Uno de los servicios seleccionados ya no está disponible.");
            }

            var byId = services.ToDictionary(service => service.Id);
            var orderedServices = ids.Select(id => byId[id]).ToList();
            var totalDuration = BookingRules.TotalDurationMinutes(orderedServices.Count);
            var endUtc = startUtc.AddMinutes(totalDuration);
            var nowUtc = NowUtc;
            var occupied = await GetOccupiedForDateAsync(date, null, nowUtc, lockToken);

            if (HasOverlap(occupied, startUtc, endUtc))
            {
                return BookingResult<BookingResultDto>.Fail(
                    BookingError.Conflict,
                    "La franja seleccionada ya no está disponible. Elige otra hora.");
            }

            var appointments = new List<Appointment>();

            for (var index = 0; index < orderedServices.Count; index++)
            {
                var service = orderedServices[index];
                var itemStartUtc = startUtc.AddMinutes(index * BookingRules.AppointmentDurationMinutes);

                appointments.Add(new Appointment
                {
                    UserId = userId,
                    ServiceId = service.Id,
                    ServiceName = service.Name,
                    ServicePrice = service.Price,
                    StartUtc = itemStartUtc,
                    EndUtc = itemStartUtc.AddMinutes(BookingRules.AppointmentDurationMinutes),
                    Status = AppointmentStatus.PendientePago,
                    Notes = notes,
                    CreatedAtUtc = nowUtc
                });
            }

            // La franja queda retenida 15 minutos; la orden nace Pendiente y el cliente recibe
            // la URL del checkout. Si la pasarela falla no se guarda nada y la franja se libera.
            var order = _payments.CreateOrderForBooking(userId, command.PayerEmail, appointments, nowUtc);
            try
            {
                await _payments.StartCheckoutAsync(order, lockToken);
            }
            catch (PaymentGatewayUnavailableException)
            {
                return BookingResult<BookingResultDto>.Fail(BookingError.Payment, PaymentStartErrorMessage);
            }

            _payments.AddOrder(order);
            _repository.AddRange(appointments);
            await _repository.SaveChangesAsync(lockToken);

            var dtos = appointments
                .OrderBy(appointment => appointment.StartUtc)
                .Select(appointment => ToDto(appointment, nowUtc, isAdmin: false))
                .ToList();

            return BookingResult<BookingResultDto>.Ok(new BookingResultDto(
                dtos,
                dtos.Sum(dto => dto.ServicePrice),
                totalDuration,
                startUtc,
                endUtc,
                _payments.ToCheckoutDto(order)));
        }, cancellationToken);
    }

    public async Task<BookingResult<IReadOnlyList<AppointmentDto>>> GetMineAsync(
        string userId,
        CancellationToken cancellationToken = default)
    {
        var appointments = await _repository.GetByUserAsync(userId, cancellationToken);
        var nowUtc = NowUtc;

        IReadOnlyList<AppointmentDto> dtos = appointments
            .Select(appointment => ToDto(appointment, nowUtc, isAdmin: false))
            .ToList();

        return BookingResult<IReadOnlyList<AppointmentDto>>.Ok(dtos);
    }

    /// <summary>
    /// Cancela una cita. Si está pendiente de pago, libera la retención sin devolución.
    /// Si está pagada: el cliente con 24 h o más recibe devolución automática; con menos de
    /// 24 h puede cancelar pero no se le devuelve el dinero; el administrador siempre devuelve.
    /// </summary>
    public async Task<BookingResult<AppointmentDto>> CancelAsync(
        string userId,
        bool isAdmin,
        int appointmentId,
        CancellationToken cancellationToken = default)
    {
        return await _repository.WithExclusiveBookingLockAsync(async lockToken =>
        {
            var appointment = await _repository.GetByIdAsync(appointmentId, lockToken);
            if (appointment is null || (!isAdmin && !string.Equals(appointment.UserId, userId, StringComparison.Ordinal)))
            {
                return BookingResult<AppointmentDto>.Fail(BookingError.NotFound, "Cita no encontrada.");
            }

            if (appointment.Status is not (AppointmentStatus.Programada or AppointmentStatus.PendientePago))
            {
                return BookingResult<AppointmentDto>.Fail(
                    BookingError.Conflict,
                    "Solo se pueden cancelar citas programadas o pendientes de pago.");
            }

            var nowUtc = NowUtc;
            if (appointment.Status == AppointmentStatus.PendientePago)
            {
                var pendingOrder = appointment.PaymentOrder;
                if (pendingOrder is not null && pendingOrder.Status == PaymentStatus.Pendiente)
                {
                    _payments.CancelPendingOrder(pendingOrder, nowUtc);
                }
                else
                {
                    appointment.Status = AppointmentStatus.Cancelada;
                }

                await _repository.SaveChangesAsync(lockToken);
                return BookingResult<AppointmentDto>.Ok(ToDto(appointment, nowUtc, isAdmin));
            }

            if (!isAdmin && appointment.StartUtc <= nowUtc)
            {
                return BookingResult<AppointmentDto>.Fail(
                    BookingError.Validation,
                    "La cita ya comenzó o pasó; no se puede cancelar.");
            }

            var order = appointment.PaymentOrder;
            if (order is not null && order.HasApprovedPayment)
            {
                try
                {
                    await _payments.RefundCancelledAppointmentAsync(order, appointment, isAdmin, nowUtc, lockToken);
                }
                catch (PaymentGatewayUnavailableException)
                {
                    return BookingResult<AppointmentDto>.Fail(BookingError.Payment, RefundErrorMessage);
                }
            }

            appointment.Status = AppointmentStatus.Cancelada;
            await _repository.SaveChangesAsync(lockToken);

            return BookingResult<AppointmentDto>.Ok(ToDto(appointment, nowUtc, isAdmin));
        }, cancellationToken);
    }

    public async Task<BookingResult<AppointmentDto>> RescheduleAsync(
        string userId,
        bool isAdmin,
        int appointmentId,
        RescheduleAppointmentCommand command,
        CancellationToken cancellationToken = default)
    {
        var appointment = await _repository.GetByIdAsync(appointmentId, cancellationToken);
        if (appointment is null || (!isAdmin && !string.Equals(appointment.UserId, userId, StringComparison.Ordinal)))
        {
            return BookingResult<AppointmentDto>.Fail(BookingError.NotFound, "Cita no encontrada.");
        }

        if (appointment.Status != AppointmentStatus.Programada)
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Conflict,
                "Solo se pueden reprogramar citas que estén programadas.");
        }

        var nowUtc = NowUtc;
        if (!isAdmin && !BookingRules.MeetsClientNotice(appointment.StartUtc, nowUtc))
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Validation,
                "Solo puedes reprogramar con al menos 24 horas de anticipación.");
        }

        if (!TryParseDate(command.Date, out var date) || !TryParseTime(command.StartTime, out var start))
        {
            return BookingResult<AppointmentDto>.Fail(BookingError.Validation, "La fecha o la hora no son válidas.");
        }

        var closed = await GetClosedInfoAsync(date, cancellationToken);
        if (!closed.IsOpen)
        {
            return BookingResult<AppointmentDto>.Fail(BookingError.Validation, closed.Message!);
        }

        if (!BookingRules.FitsInBlock(start, 1))
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Validation,
                "La hora seleccionada está fuera del horario de atención.");
        }

        var newStartUtc = ToUtc(date, start);
        if (newStartUtc <= nowUtc)
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Validation,
                "No se puede reprogramar a una hora que ya pasó.");
        }

        var targetServiceId = command.ServiceId ?? appointment.ServiceId;
        var isPaid = appointment.PaymentOrder?.HasApprovedPayment == true;

        // Una cita ya pagada conserva el servicio y el importe cobrado: solo cambia de fecha y hora.
        if (isPaid && targetServiceId != appointment.ServiceId)
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Validation,
                "No puedes cambiar el servicio de una cita ya pagada. Solo puedes cambiar la fecha y la hora.");
        }

        return await _repository.WithExclusiveBookingLockAsync(async lockToken =>
        {
            var services = await _repository.GetActiveServicesAsync([targetServiceId], lockToken);
            if (services.Count == 0)
            {
                return BookingResult<AppointmentDto>.Fail(
                    BookingError.Validation,
                    "El servicio seleccionado ya no está disponible.");
            }

            var newEndUtc = newStartUtc.AddMinutes(BookingRules.AppointmentDurationMinutes);
            var lockNowUtc = NowUtc;
            var occupied = await GetOccupiedForDateAsync(date, appointment.Id, lockNowUtc, lockToken);

            if (HasOverlap(occupied, newStartUtc, newEndUtc))
            {
                return BookingResult<AppointmentDto>.Fail(
                    BookingError.Conflict,
                    "La nueva franja ya no está disponible. Elige otra hora.");
            }

            if (!isPaid)
            {
                // Citas sin pago aprobado (antiguas o semilla sin orden): el precio se actualiza
                // al vigente del servicio, como antes de incorporar el pago en línea.
                var service = services[0];
                appointment.ServiceId = service.Id;
                appointment.ServiceName = service.Name;
                appointment.ServicePrice = service.Price;
            }

            appointment.StartUtc = newStartUtc;
            appointment.EndUtc = newEndUtc;
            appointment.Status = AppointmentStatus.Programada;

            await _repository.SaveChangesAsync(lockToken);

            return BookingResult<AppointmentDto>.Ok(ToDto(appointment, lockNowUtc, isAdmin));
        }, cancellationToken);
    }

    /// <summary>Solo administrador: marca como Atendida una cita Programada cuya hora de inicio ya pasó.</summary>
    public async Task<BookingResult<AppointmentDto>> MarkAttendedAsync(
        int appointmentId,
        CancellationToken cancellationToken = default)
    {
        var appointment = await _repository.GetByIdAsync(appointmentId, cancellationToken);
        if (appointment is null)
        {
            return BookingResult<AppointmentDto>.Fail(BookingError.NotFound, "Cita no encontrada.");
        }

        if (appointment.Status != AppointmentStatus.Programada)
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Conflict,
                "Solo se pueden marcar como atendidas citas que estén programadas.");
        }

        var nowUtc = NowUtc;
        if (nowUtc < appointment.StartUtc)
        {
            return BookingResult<AppointmentDto>.Fail(
                BookingError.Validation,
                "Solo se puede marcar como atendida cuando la hora de inicio ya pasó.");
        }

        appointment.Status = AppointmentStatus.Atendida;
        await _repository.SaveChangesAsync(cancellationToken);

        return BookingResult<AppointmentDto>.Ok(ToDto(appointment, nowUtc, isAdmin: true));
    }

    private DateTime NowUtc => _timeProvider.GetUtcNow().UtcDateTime;

    private DateOnly TodayLima => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(NowUtc, _timeZone));

    private DateTime ToUtc(DateOnly date, TimeOnly time)
    {
        var local = DateTime.SpecifyKind(date.ToDateTime(time), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, _timeZone);
    }

    private async Task<(bool IsOpen, string? Reason, string? Message)> GetClosedInfoAsync(
        DateOnly date,
        CancellationToken cancellationToken)
    {
        if (date < TodayLima)
        {
            return (false, "past_date", "No se puede reservar en una fecha que ya pasó.");
        }

        if (!BookingRules.IsWeekday(date))
        {
            return (false, "weekend", "No atendemos sábados ni domingos. Elige un día de lunes a viernes.");
        }

        var holiday = await _repository.GetHolidayAsync(date, cancellationToken);
        if (holiday is not null)
        {
            return (
                false,
                "holiday",
                $"El {date.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture)} es feriado ({holiday.Name}). Elige otra fecha.");
        }

        return (true, null, null);
    }

    private async Task<IReadOnlyList<Appointment>> GetOccupiedForDateAsync(
        DateOnly date,
        int? excludeAppointmentId,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var dayStartUtc = ToUtc(date, new TimeOnly(0, 0));
        var dayEndUtc = ToUtc(date.AddDays(1), new TimeOnly(0, 0));

        return await _repository.GetOccupiedForRangeAsync(
            dayStartUtc,
            dayEndUtc,
            nowUtc,
            excludeAppointmentId,
            cancellationToken);
    }

    private static bool HasOverlap(IReadOnlyList<Appointment> occupied, DateTime startUtc, DateTime endUtc)
    {
        return occupied.Any(appointment => appointment.StartUtc < endUtc && appointment.EndUtc > startUtc);
    }

    private static AppointmentDto ToDto(Appointment appointment, DateTime nowUtc, bool isAdmin)
    {
        // Cancelar siempre está disponible para citas activas (con menos de 24 h el cliente
        // cancela sin devolución); reprogramar exige el aviso mínimo de 24 h.
        var canCancel = appointment.Status is AppointmentStatus.Programada or AppointmentStatus.PendientePago;
        var canReschedule = appointment.Status == AppointmentStatus.Programada &&
                            (isAdmin || BookingRules.MeetsClientNotice(appointment.StartUtc, nowUtc));
        var order = appointment.PaymentOrder;
        var canPay = appointment.Status == AppointmentStatus.PendientePago &&
                     order is not null &&
                     order.Status == PaymentStatus.Pendiente &&
                     nowUtc < order.ExpiresAtUtc;

        // SQL Server datetime2 no conserva DateTimeKind: se marca UTC explícitamente para que
        // el JSON salga con sufijo Z y el navegador no lo interprete como hora local.
        return new AppointmentDto(
            appointment.Id,
            appointment.ServiceId,
            appointment.ServiceName,
            appointment.ServicePrice,
            DateTime.SpecifyKind(appointment.StartUtc, DateTimeKind.Utc),
            DateTime.SpecifyKind(appointment.EndUtc, DateTimeKind.Utc),
            appointment.Status.ToString(),
            appointment.Notes,
            DateTime.SpecifyKind(appointment.CreatedAtUtc, DateTimeKind.Utc),
            canCancel,
            canReschedule,
            order?.Reference,
            order?.Status.ToString(),
            canPay ? order?.CheckoutUrl : null,
            order is null ? null : DateTime.SpecifyKind(order.ExpiresAtUtc, DateTimeKind.Utc),
            order?.RefundedAmount ?? 0m);
    }

    private static List<int> NormalizeServiceIds(IReadOnlyList<int>? serviceIds)
    {
        return (serviceIds ?? [])
            .Where(id => id > 0)
            .Distinct()
            .ToList();
    }

    private static string? NormalizeNotes(string? notes)
    {
        var trimmed = notes?.Trim();
        return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
    }

    private static string FormatDate(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static bool TryParseDate(string? value, out DateOnly date)
    {
        return DateOnly.TryParseExact(
            value?.Trim(),
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }

    private static bool TryParseTime(string? value, out TimeOnly time)
    {
        return TimeOnly.TryParseExact(
            value?.Trim(),
            ["HH:mm", "H:mm"],
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out time);
    }

    private static TimeZoneInfo ResolveTimeZone(string? timeZoneId)
    {
        var id = string.IsNullOrWhiteSpace(timeZoneId) ? "America/Lima" : timeZoneId;

        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(id);
        }
        catch (TimeZoneNotFoundException)
        {
            // Perú no tiene horario de verano: UTC-5 todo el año.
            return TimeZoneInfo.CreateCustomTimeZone("America/Lima", TimeSpan.FromHours(-5), "Lima", "Lima");
        }
    }
}
