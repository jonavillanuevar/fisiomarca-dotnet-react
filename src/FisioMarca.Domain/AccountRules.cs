using System.Net.Mail;

namespace FisioMarca.Domain;

/// <summary>
/// Reglas puras de cuentas: política de contraseña, normalización de email y validación de datos de perfil.
/// </summary>
public static class AccountRules
{
    public const int PasswordMinLength = 8;
    public const int PasswordMaxLength = 128;
    public const int FullNameMaxLength = 150;
    public const int PhoneMaxLength = 30;

    public const string PasswordRequirementMessage =
        "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un dígito.";

    public const string PasswordTooLongMessage =
        "La contraseña no puede tener más de 128 caracteres.";

    public static bool IsValidPassword(string? password)
    {
        return !string.IsNullOrEmpty(password)
            && password.Length >= PasswordMinLength
            && password.Length <= PasswordMaxLength
            && password.Any(char.IsUpper)
            && password.Any(char.IsLower)
            && password.Any(char.IsDigit);
    }

    public static string NormalizeEmail(string? email)
    {
        return (email ?? string.Empty).Trim().ToLowerInvariant();
    }

    public static bool IsValidEmail(string? email)
    {
        var normalized = NormalizeEmail(email);
        if (normalized.Length == 0 || normalized.Length > 254 || normalized.Any(char.IsWhiteSpace))
        {
            return false;
        }

        return MailAddress.TryCreate(normalized, out var parsed)
            && string.Equals(parsed.Address, normalized, StringComparison.OrdinalIgnoreCase);
    }

    public static string NormalizeFullName(string? fullName)
    {
        return string.Join(
            ' ',
            (fullName ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
    }

    public static bool IsValidFullName(string? fullName)
    {
        var normalized = NormalizeFullName(fullName);
        return normalized.Length is > 0 and <= FullNameMaxLength;
    }

    public static string? NormalizePhone(string? phone)
    {
        var trimmed = (phone ?? string.Empty).Trim();
        return trimmed.Length == 0 ? null : trimmed;
    }

    public static bool IsValidPhone(string? phone)
    {
        var normalized = NormalizePhone(phone);
        if (normalized is null)
        {
            return true;
        }

        if (normalized.Length > PhoneMaxLength)
        {
            return false;
        }

        var digits = 0;
        foreach (var character in normalized)
        {
            if (char.IsDigit(character))
            {
                digits++;
            }
            else if (character is not (' ' or '+' or '-' or '(' or ')'))
            {
                return false;
            }
        }

        return digits is >= 6 and <= 15;
    }
}
