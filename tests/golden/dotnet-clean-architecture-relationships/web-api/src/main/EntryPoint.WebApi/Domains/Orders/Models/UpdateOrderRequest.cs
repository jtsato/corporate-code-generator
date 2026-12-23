using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record UpdateOrderRequest
{
    [JsonPropertyName("total")]
    public decimal? Total { get; init; }
    [JsonPropertyName("status")]
    public string? Status { get; init; }
    [JsonPropertyName("customerId")]
    public Guid? CustomerId { get; init; }
}
