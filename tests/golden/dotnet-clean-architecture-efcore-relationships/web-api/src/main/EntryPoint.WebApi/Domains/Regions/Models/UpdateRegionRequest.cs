using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;

public sealed record UpdateRegionRequest
{
    [JsonPropertyName("name")]
    public string? Name { get; init; }
}
