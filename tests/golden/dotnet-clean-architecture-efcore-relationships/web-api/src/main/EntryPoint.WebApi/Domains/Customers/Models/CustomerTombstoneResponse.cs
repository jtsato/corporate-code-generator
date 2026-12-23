using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;

public sealed record CustomerTombstoneResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("name")]
    public required string Name { get; init; }
    [JsonPropertyName("deletedAt")]
    public required DateTimeOffset DeletedAt { get; init; }
}
