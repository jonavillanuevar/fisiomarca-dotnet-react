using System.ComponentModel.DataAnnotations;

namespace FisioMarca.Api.Contracts;

public sealed class RegisterRequest
{
    [Required(ErrorMessage = "Ingresa tu nombre completo.")]
    [StringLength(150, ErrorMessage = "El nombre completo no puede superar los 150 caracteres.")]
    public string? FullName { get; set; }

    [Required(ErrorMessage = "Ingresa tu correo electrónico.")]
    [EmailAddress(ErrorMessage = "Ingresa un correo electrónico válido.")]
    [StringLength(254, ErrorMessage = "El correo electrónico no puede superar los 254 caracteres.")]
    public string? Email { get; set; }

    [StringLength(30, ErrorMessage = "El teléfono no puede superar los 30 caracteres.")]
    public string? Phone { get; set; }

    [Required(ErrorMessage = "Ingresa una contraseña.")]
    public string? Password { get; set; }

    [Required(ErrorMessage = "Confirma tu contraseña.")]
    public string? ConfirmPassword { get; set; }
}

public sealed class LoginRequest
{
    [Required(ErrorMessage = "Ingresa tu correo electrónico.")]
    [EmailAddress(ErrorMessage = "Ingresa un correo electrónico válido.")]
    public string? Email { get; set; }

    [Required(ErrorMessage = "Ingresa tu contraseña.")]
    public string? Password { get; set; }
}

public sealed class ForgotPasswordRequest
{
    [Required(ErrorMessage = "Ingresa tu correo electrónico.")]
    [EmailAddress(ErrorMessage = "Ingresa un correo electrónico válido.")]
    public string? Email { get; set; }
}

public sealed class ResetPasswordRequest
{
    [Required(ErrorMessage = "El enlace no contiene un correo válido.")]
    [EmailAddress(ErrorMessage = "El enlace no contiene un correo válido.")]
    public string? Email { get; set; }

    [Required(ErrorMessage = "El enlace no contiene un token válido.")]
    public string? Token { get; set; }

    [Required(ErrorMessage = "Ingresa una contraseña nueva.")]
    public string? NewPassword { get; set; }

    [Required(ErrorMessage = "Confirma tu contraseña nueva.")]
    public string? ConfirmPassword { get; set; }
}

public sealed class UpdateProfileRequest
{
    [Required(ErrorMessage = "Ingresa tu nombre completo.")]
    [StringLength(150, ErrorMessage = "El nombre completo no puede superar los 150 caracteres.")]
    public string? FullName { get; set; }

    [StringLength(30, ErrorMessage = "El teléfono no puede superar los 30 caracteres.")]
    public string? Phone { get; set; }
}

public sealed class ChangePasswordRequest
{
    [Required(ErrorMessage = "Ingresa tu contraseña actual.")]
    public string? CurrentPassword { get; set; }

    [Required(ErrorMessage = "Ingresa una contraseña nueva.")]
    public string? NewPassword { get; set; }

    [Required(ErrorMessage = "Confirma tu contraseña nueva.")]
    public string? ConfirmPassword { get; set; }
}
