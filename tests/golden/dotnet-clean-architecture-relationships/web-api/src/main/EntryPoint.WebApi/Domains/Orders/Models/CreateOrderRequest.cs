using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record CreateOrderRequest
{
    [JsonPropertyName("id")]
    public Guid? Id { get; init; }
    [JsonPropertyName("total")]
    public decimal? Total { get; init; }
    [JsonPropertyName("status")]
    public string? Status { get; init; }
    [JsonPropertyName("customerId")]
    public Guid? CustomerId { get; init; }
}
