using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;

public sealed record CreateCustomerRequest
{
    [JsonPropertyName("id")]
    public Guid? Id { get; init; }
    [JsonPropertyName("name")]
    public string? Name { get; init; }
    [JsonPropertyName("regionId")]
    public Guid? RegionId { get; init; }
}
