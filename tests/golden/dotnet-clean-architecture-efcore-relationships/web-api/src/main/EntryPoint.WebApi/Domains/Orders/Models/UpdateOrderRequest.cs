using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record UpdateOrderRequest
{
    [JsonPropertyName("total")]
    public decimal? Total { get; init; }
    [JsonPropertyName("billingCustomerId")]
    public Guid? BillingCustomerId { get; init; }
    [JsonPropertyName("shippingCustomerId")]
    public Guid? ShippingCustomerId { get; init; }
    [JsonPropertyName("regionId")]
    public Guid? RegionId { get; init; }
}
