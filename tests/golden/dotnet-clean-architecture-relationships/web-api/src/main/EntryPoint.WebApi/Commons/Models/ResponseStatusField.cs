using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Models;

public sealed record ResponseStatusField
{
    [JsonPropertyName("name")]
    public required string Name { get; init; }
    [JsonPropertyName("message")]
    public required string Message { get; init; }
}
