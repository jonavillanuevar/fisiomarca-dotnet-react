namespace FisioMarca.Application.Admin;

/// <summary>Reglas comunes de paginación para los listados del panel.</summary>
public static class Pagination
{
    public const int DefaultPageSize = 10;
    public const int MaxPageSize = 50;

    public static bool TryNormalize(
        int? page,
        int? pageSize,
        out int normalizedPage,
        out int normalizedPageSize,
        out string? error)
    {
        normalizedPage = page ?? 1;
        normalizedPageSize = pageSize ?? DefaultPageSize;
        error = null;

        if (normalizedPage < 1)
        {
            error = "La página debe ser mayor o igual a 1.";
            return false;
        }

        if (normalizedPageSize < 1 || normalizedPageSize > MaxPageSize)
        {
            error = $"El tamaño de página debe estar entre 1 y {MaxPageSize}.";
            return false;
        }

        return true;
    }

    public static int TotalPages(int totalItems, int pageSize) =>
        totalItems <= 0 ? 0 : (int)Math.Ceiling(totalItems / (double)pageSize);

    public static int ClampPage(int requestedPage, int totalPages) =>
        totalPages > 0 && requestedPage > totalPages ? totalPages : requestedPage;
}
