namespace FisioMarca.Api.Contracts;

public sealed class SimulatePaymentRequest
{
    /// <summary>Resultado simulado del checkout: approved, rejected o pending.</summary>
    public string? Outcome { get; set; }
}
