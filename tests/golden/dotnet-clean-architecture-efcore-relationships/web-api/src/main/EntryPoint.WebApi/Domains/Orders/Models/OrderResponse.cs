using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record OrderResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("total")]
    public required decimal Total { get; init; }
    [JsonPropertyName("billingCustomerId")]
    public required Guid BillingCustomerId { get; init; }
    [JsonPropertyName("shippingCustomerId")]
    public Guid? ShippingCustomerId { get; init; }
    [JsonPropertyName("regionId")]
    public Guid? RegionId { get; init; }
}
