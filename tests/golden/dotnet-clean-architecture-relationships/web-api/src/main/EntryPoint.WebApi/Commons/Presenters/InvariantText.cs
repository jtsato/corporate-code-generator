using System.Globalization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;

internal static class InvariantText
{
    private const string DateFormat = "yyyy-MM-dd";

    private const string DateTimeOffsetFormat = "yyyy-MM-dd'T'HH:mm:ss.FFFFFFFzzz";

    private const string UtcDateTimeFormat = "yyyy-MM-dd'T'HH:mm:ss.FFFFFFF'Z'";

    public static bool TryParse(string text, out Guid value) => Guid.TryParseExact(text, "D", out value);

    public static bool TryParse(string text, out int value) =>
        int.TryParse(text, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out value);

    public static bool TryParse(string text, out long value) =>
        long.TryParse(text, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out value);

    public static bool TryParse(string text, out decimal value) =>
        decimal.TryParse(text, NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out value);

    public static bool TryParse(string text, out bool value) => bool.TryParse(text, out value);

    public static bool TryParse(string text, out DateOnly value) =>
        DateOnly.TryParseExact(text, DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out value);

    public static bool TryParse(string text, out DateTimeOffset value) =>
        DateTimeOffset.TryParseExact(text, DateTimeOffsetFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out value)
        || DateTimeOffset.TryParseExact(text, UtcDateTimeFormat, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out value);

    public static string Format(string value) => Uri.EscapeDataString(value);

    public static string Format(Guid value) => value.ToString("D", CultureInfo.InvariantCulture);

    public static string Format(int value) => value.ToString(CultureInfo.InvariantCulture);

    public static string Format(long value) => value.ToString(CultureInfo.InvariantCulture);

    public static string Format(decimal value) => value.ToString(CultureInfo.InvariantCulture);

    public static string Format(bool value) => value ? "true" : "false";

    public static string Format(DateOnly value) => value.ToString(DateFormat, CultureInfo.InvariantCulture);

    public static string Format(DateTimeOffset value) =>
        Uri.EscapeDataString(value.ToString(DateTimeOffsetFormat, CultureInfo.InvariantCulture));
}
