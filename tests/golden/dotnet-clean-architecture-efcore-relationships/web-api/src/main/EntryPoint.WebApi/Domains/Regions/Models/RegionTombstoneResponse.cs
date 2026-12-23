using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;

public sealed record RegionTombstoneResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("name")]
    public required string Name { get; init; }
    [JsonPropertyName("deletedAt")]
    public required DateTimeOffset DeletedAt { get; init; }
}
