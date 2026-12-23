using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;

public sealed record CustomerResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("name")]
    public required string Name { get; init; }
    [JsonPropertyName("regionId")]
    public required Guid RegionId { get; init; }
    [JsonPropertyName("createdAt")]
    public required DateTimeOffset CreatedAt { get; init; }
    [JsonPropertyName("updatedAt")]
    public required DateTimeOffset UpdatedAt { get; init; }
}
