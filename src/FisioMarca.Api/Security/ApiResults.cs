using FisioMarca.Application.Accounts;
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
}
