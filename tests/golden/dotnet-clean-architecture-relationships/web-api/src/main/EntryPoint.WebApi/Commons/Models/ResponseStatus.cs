using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Models;

public sealed record ResponseStatus
{
    [JsonPropertyName("code")]
    public required int Code { get; init; }
    [JsonPropertyName("message")]
    public required string Message { get; init; }
    [JsonPropertyName("fields")]
    public required IReadOnlyList<ResponseStatusField> Fields { get; init; }
}
