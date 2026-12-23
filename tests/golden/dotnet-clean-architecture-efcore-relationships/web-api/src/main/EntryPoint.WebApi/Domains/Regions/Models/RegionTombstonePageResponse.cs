using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;

public sealed record RegionTombstonePageResponse
{
    [JsonPropertyName("items")]
    public required IReadOnlyList<RegionTombstoneResponse> Items { get; init; }
    [JsonPropertyName("page")]
    public required int Page { get; init; }
    [JsonPropertyName("size")]
    public required int Size { get; init; }
    [JsonPropertyName("totalItems")]
    public required long TotalItems { get; init; }
    [JsonPropertyName("totalPages")]
    public required long TotalPages { get; init; }
}
