using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Customers.Models;

public sealed record CreateCustomerRequest
{
    [JsonPropertyName("id")]
    public Guid? Id { get; init; }
    [JsonPropertyName("name")]
    public string? Name { get; init; }
    [JsonPropertyName("email")]
    public string? Email { get; init; }
}
