using System.Text.Json;
using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;

public sealed class DateTimeOffsetJsonConverter : JsonConverter<DateTimeOffset>
{
    public override DateTimeOffset Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.String && InvariantText.TryParse(reader.GetString()!, out DateTimeOffset value))
        {
            return value;
        }

        throw new JsonException();
    }

    public override void Write(Utf8JsonWriter writer, DateTimeOffset value, JsonSerializerOptions options)
    {
        ArgumentNullException.ThrowIfNull(writer);

        writer.WriteStringValue(value);
    }
}
