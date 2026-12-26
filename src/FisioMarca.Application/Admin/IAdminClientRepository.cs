namespace FisioMarca.Application.Admin;

public sealed record AdminClientRecord(
    string Id,
    string FullName,
    string Email,
    string? Phone,
    int TotalAppointments,
    int Scheduled,
    int Attended,
    int Cancelled,
    decimal Revenue,
    DateTime? NextAppointmentUtc,
    DateTime? LastAppointmentUtc);

public interface IAdminClientRepository
{
    Task<int> CountAsync(string? search, CancellationToken cancellationToken);

    Task<IReadOnlyList<AdminClientRecord>> SearchAsync(
        string? search,
        DateTime nowUtc,
        int skip,
        int take,
        CancellationToken cancellationToken);
}
