using System.Text.Json;
using System.Text.Json.Serialization;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons.Presenters;

public sealed class DateTimeOffsetJsonConverterTests
{
    [Fact]
    public void ReadsAValueWithAnOffset()
    {
        var result = JsonSerializer.Deserialize<Sample>("""{"at":"2025-01-01T00:00:00-03:00"}""");

        Assert.Equal(new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.FromHours(-3)), result?.At);
    }

    [Fact]
    public void ReadsAUtcValue()
    {
        var result = JsonSerializer.Deserialize<Sample>("""{"at":"2025-01-01T00:00:00Z"}""");

        Assert.Equal(new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero), result?.At);
    }

    [Fact]
    public void RejectsAValueWithoutAnOffset()
    {
        var exception = Assert.Throws<JsonException>(
            () => JsonSerializer.Deserialize<Sample>("""{"at":"2025-01-01T00:00:00"}"""));

        Assert.Equal("$.at", exception.Path);
    }

    private sealed record Sample
    {
        [JsonPropertyName("at")]
        [JsonConverter(typeof(DateTimeOffsetJsonConverter))]
        public DateTimeOffset? At { get; init; }
    }
}
