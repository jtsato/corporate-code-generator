using System.Globalization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Localization;

public static class LocaleNegotiation
{
    public const string DefaultLocale = "en";

    private const int MaximumSubtagLength = 8;

    private static readonly (string Tag, string Language)[] Supported =
    [
        ("en", "en"),
        ("pt-BR", "pt"),
    ];

    public static string Negotiate(string? acceptLanguage)
    {
        if (string.IsNullOrWhiteSpace(acceptLanguage))
        {
            return DefaultLocale;
        }

        var best = DefaultLocale;
        var bestWeight = 0m;

        foreach (var entry in acceptLanguage.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var parts = entry.Split(';', StringSplitOptions.TrimEntries);

            if (!TryWeightOf(parts, out var weight) || weight <= bestWeight)
            {
                continue;
            }

            var locale = LocaleOf(parts[0]);

            if (locale is not null)
            {
                best = locale;
                bestWeight = weight;
            }
        }

        return best;
    }

    private static bool TryWeightOf(string[] parts, out decimal weight)
    {
        weight = 1m;

        foreach (var parameter in parts.Skip(1))
        {
            if (!parameter.StartsWith("q=", StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            if (!decimal.TryParse(parameter[2..], NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out weight) || weight > 1m)
            {
                return false;
            }
        }

        return true;
    }

    private static string? LocaleOf(string tag)
    {
        if (tag == "*")
        {
            return DefaultLocale;
        }

        var subtags = tag.Split('-');

        if (!subtags.All(IsSubtag) || !subtags[0].All(char.IsAsciiLetter))
        {
            return null;
        }

        foreach (var (supportedTag, language) in Supported)
        {
            if (string.Equals(subtags[0], language, StringComparison.OrdinalIgnoreCase))
            {
                return supportedTag;
            }
        }

        return null;
    }

    private static bool IsSubtag(string subtag) =>
        subtag.Length is > 0 and <= MaximumSubtagLength && subtag.All(char.IsAsciiLetterOrDigit);
}
