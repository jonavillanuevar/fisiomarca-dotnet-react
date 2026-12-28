using FisioMarca.Application.Accounts;
using FisioMarca.Application.Bookings;
using Microsoft.AspNetCore.Mvc;

namespace FisioMarca.Api.Security;

public static class ApiResults
{
    public static IActionResult Error(AccountError errorType, string? message)
    {
        var body = new { message = message ?? "Ocurrió un error inesperado." };

        return errorType switch
        {
            AccountError.Unauthorized => new UnauthorizedObjectResult(body),
            AccountError.NotFound => new NotFoundObjectResult(body),
            _ => new BadRequestObjectResult(body)
        };
    }

    public static IActionResult Error(BookingError errorType, string? message)
    {
        var body = new { message = message ?? "Ocurrió un error inesperado." };

        return errorType switch
        {
            BookingError.Unauthorized => new UnauthorizedObjectResult(body),
            BookingError.NotFound => new NotFoundObjectResult(body),
            BookingError.Conflict => new ConflictObjectResult(body),
            BookingError.Payment => new ObjectResult(body) { StatusCode = StatusCodes.Status502BadGateway },
            _ => new BadRequestObjectResult(body)
        };
    }
}
