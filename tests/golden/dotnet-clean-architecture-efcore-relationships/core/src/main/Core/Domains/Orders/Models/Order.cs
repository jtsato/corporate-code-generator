namespace Io.Example.Diamond.Core.Domains.Orders.Models;

public sealed record Order
{
    public required Guid Id { get; init; }
    public required decimal Total { get; init; }
    public required Guid BillingCustomerId { get; init; }
    public Guid? ShippingCustomerId { get; init; }
    public Guid? RegionId { get; init; }
}
