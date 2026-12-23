using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Localization;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons.Localization;

public sealed class LocaleNegotiationTests
{
    [Theory]
    [InlineData(null, "en")]
    [InlineData("", "en")]
    [InlineData("pt-BR", "pt-BR")]
    [InlineData("pt", "pt-BR")]
    [InlineData("PT-br", "pt-BR")]
    [InlineData("pt-PT", "pt-BR")]
    [InlineData("en-US", "en")]
    [InlineData("fr-FR", "en")]
    [InlineData("de;q=1.0, pt;q=0.1", "pt-BR")]
    [InlineData("pt;q=0.5, en;q=0.9", "en")]
    [InlineData("pt;q=0, en;q=0.1", "en")]
    [InlineData("pt;q=high", "en")]
    [InlineData("pt;q=7", "en")]
    [InlineData("*", "en")]
    [InlineData("pt_BR", "en")]
    [InlineData(",, pt-BR ;q=0.8", "pt-BR")]
    [InlineData("en, pt", "en")]
    public void NegotiatesTheSupportedLocale(string? acceptLanguage, string expected)
    {
        Assert.Equal(expected, LocaleNegotiation.Negotiate(acceptLanguage));
    }

    [Fact]
    public void AlwaysReturnsASupportedLocale()
    {
        var hostile = new[]
        {
            new string('a', 100_000),
            new string(',', 100_000),
            new string(';', 100_000),
            ",;,;q=,;q=;;=",
            "pt;q=" + new string('9', 5_000),
            "pt;q=-1",
            "\u0000\uFFFF-\u00E9",
            "-",
            "pt-",
            "-pt",
        };

        foreach (var acceptLanguage in hostile)
        {
            Assert.Contains(LocaleNegotiation.Negotiate(acceptLanguage), MessageCatalog.Locales);
        }
    }
}
