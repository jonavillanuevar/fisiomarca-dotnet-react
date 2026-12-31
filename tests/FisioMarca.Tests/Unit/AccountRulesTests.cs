using FisioMarca.Domain;

namespace FisioMarca.Tests.Unit;

public class AccountRulesTests
{
    [Theory]
    [InlineData("Password1")]
    [InlineData("Abcdefg1")]
    [InlineData("A1bcdefg")]
    [InlineData("ClaveSegura2026")]
    public void IsValidPassword_WithPolicyCompliantPassword_ReturnsTrue(string password)
    {
        Assert.True(AccountRules.IsValidPassword(password));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Short1")]
    [InlineData("Abcdef1")]
    [InlineData("sinmayuscula1")]
    [InlineData("SINMINUSCULA1")]
    [InlineData("SinDigitos")]
    [InlineData("A1" + "abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz")]
    public void IsValidPassword_WithInvalidPassword_ReturnsFalse(string? password)
    {
        Assert.False(AccountRules.IsValidPassword(password));
    }

    [Theory]
    [InlineData("cliente@demo.com", "cliente@demo.com")]
    [InlineData("  Cliente@Demo.COM  ", "cliente@demo.com")]
    [InlineData(null, "")]
    public void NormalizeEmail_TrimsAndLowercases(string? input, string expected)
    {
        Assert.Equal(expected, AccountRules.NormalizeEmail(input));
    }

    [Theory]
    [InlineData("cliente@demo.com", true)]
    [InlineData("ana.perez+fisio@example.co.uk", true)]
    [InlineData("no-es-correo", false)]
    [InlineData("ana@", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void IsValidEmail_ValidatesBasicFormat(string? email, bool expected)
    {
        Assert.Equal(expected, AccountRules.IsValidEmail(email));
    }

    [Fact]
    public void NormalizeFullName_CollapsesExtraSpaces()
    {
        Assert.Equal("Ana María Pérez", AccountRules.NormalizeFullName("  Ana   María  Pérez "));
    }

    [Theory]
    [InlineData(null, true)]
    [InlineData("", true)]
    [InlineData("   ", true)]
    [InlineData("999888777", true)]
    [InlineData("+51 999 888 777", true)]
    [InlineData("(01) 555-1234", true)]
    [InlineData("12345", false)]
    [InlineData("999888777abc", false)]
    [InlineData("+51 999 888 777 999 888 777 999 888", false)]
    public void IsValidPhone_AllowsOptionalPeruvianFormats(string? phone, bool expected)
    {
        Assert.Equal(expected, AccountRules.IsValidPhone(phone));
    }

    [Fact]
    public void NormalizePhone_ReturnsNullWhenBlank()
    {
        Assert.Null(AccountRules.NormalizePhone("   "));
        Assert.Equal("999888777", AccountRules.NormalizePhone("  999888777 "));
    }
}
