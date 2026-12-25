namespace FisioMarca.Application.Accounts;

public sealed record RegisterCommand(
    string FullName,
    string Email,
    string? Phone,
    string Password,
    string ConfirmPassword);

public sealed record LoginCommand(string Email, string Password);

public sealed record UpdateProfileCommand(string FullName, string? Phone);

public sealed record ChangePasswordCommand(string CurrentPassword, string NewPassword, string ConfirmPassword);

public sealed record ForgotPasswordCommand(string Email);

public sealed record ResetPasswordCommand(string Email, string Token, string NewPassword, string ConfirmPassword);
