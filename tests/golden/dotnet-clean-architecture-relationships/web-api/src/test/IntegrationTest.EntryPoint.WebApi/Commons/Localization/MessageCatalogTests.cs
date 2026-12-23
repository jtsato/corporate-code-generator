using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Localization;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons.Localization;

public sealed class MessageCatalogTests
{
    [Fact]
    public void GivesEveryLocaleTheSameKeys()
    {
        var expected = MessageCatalog.Keys(LocaleNegotiation.DefaultLocale).Order(StringComparer.Ordinal).ToArray();

        Assert.NotEmpty(expected);
        Assert.All(MessageCatalog.Locales, locale => Assert.Equal(expected, MessageCatalog.Keys(locale).Order(StringComparer.Ordinal).ToArray()));
    }

    [Fact]
    public void GivesEveryKeyANonBlankText()
    {
        Assert.All(
            MessageCatalog.Locales,
            locale => Assert.All(MessageCatalog.Keys(locale), key => Assert.False(string.IsNullOrWhiteSpace(MessageCatalog.Translate(locale, key, "")))));
    }

    [Fact]
    public void TranslatesAKnownKey()
    {
        Assert.Equal("Identificador é obrigatório.", MessageCatalog.Translate("pt-BR", "common.identifier.required", "default text"));
    }

    [Fact]
    public void FallsBackToTheDefaultTextForAnUnknownKey()
    {
        Assert.Equal("default text", MessageCatalog.Translate("pt-BR", "unknown.key", "default text"));
    }

    [Fact]
    public void FallsBackToTheDefaultTextForAnUnknownLocale()
    {
        Assert.Equal("default text", MessageCatalog.Translate("unknown-locale", "common.identifier.required", "default text"));
    }
}
