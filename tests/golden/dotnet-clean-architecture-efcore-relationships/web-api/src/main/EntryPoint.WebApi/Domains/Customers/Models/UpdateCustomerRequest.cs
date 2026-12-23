using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;

public sealed record UpdateCustomerRequest
{
    [JsonPropertyName("name")]
    public string? Name { get; init; }
    [JsonPropertyName("regionId")]
    public Guid? RegionId { get; init; }
}
