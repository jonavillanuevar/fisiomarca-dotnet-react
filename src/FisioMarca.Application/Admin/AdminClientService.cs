using FisioMarca.Application.Bookings;
using FisioMarca.Application.DTOs;

namespace FisioMarca.Application.Admin;

/// <summary>Listado de clientes del panel con sus métricas de citas.</summary>
public sealed class AdminClientService
{
    private const int MaxSearchLength = 100;

    private readonly IAdminClientRepository _repository;
    private readonly TimeProvider _timeProvider;

    public AdminClientService(IAdminClientRepository repository, TimeProvider timeProvider)
    {
        _repository = repository;
        _timeProvider = timeProvider;
    }

    public async Task<BookingResult<AdminClientListDto>> SearchAsync(
        string? search,
        int? page,
        int? pageSize,
        CancellationToken cancellationToken = default)
    {
        if (!Pagination.TryNormalize(page, pageSize, out var normalizedPage, out var normalizedPageSize, out var pageError))
        {
            return BookingResult<AdminClientListDto>.Fail(BookingError.Validation, pageError!);
        }

        var normalized = search?.Trim();
        if (normalized is not null && normalized.Length > MaxSearchLength)
        {
            return BookingResult<AdminClientListDto>.Fail(
                BookingError.Validation,
                $"La búsqueda no puede superar los {MaxSearchLength} caracteres.");
        }

        if (string.IsNullOrWhiteSpace(normalized))
        {
            normalized = null;
        }

        var totalItems = await _repository.CountAsync(normalized, cancellationToken);
        var totalPages = Pagination.TotalPages(totalItems, normalizedPageSize);
        var effectivePage = Pagination.ClampPage(normalizedPage, totalPages);

        var records = totalItems == 0
            ? []
            : await _repository.SearchAsync(
                normalized,
                _timeProvider.GetUtcNow().UtcDateTime,
                (effectivePage - 1) * normalizedPageSize,
                normalizedPageSize,
                cancellationToken);

        IReadOnlyList<AdminClientDto> clients = records
            .Select(record => new AdminClientDto(
                record.Id,
                record.FullName,
                record.Email,
                record.Phone,
                record.TotalAppointments,
                record.Scheduled,
                record.Attended,
                record.Cancelled,
                record.Revenue,
                record.NextAppointmentUtc is null
                    ? null
                    : DateTime.SpecifyKind(record.NextAppointmentUtc.Value, DateTimeKind.Utc),
                record.LastAppointmentUtc is null
                    ? null
                    : DateTime.SpecifyKind(record.LastAppointmentUtc.Value, DateTimeKind.Utc)))
            .ToList();

        return BookingResult<AdminClientListDto>.Ok(new AdminClientListDto(
            clients,
            effectivePage,
            normalizedPageSize,
            totalItems,
            totalPages));
    }
}
