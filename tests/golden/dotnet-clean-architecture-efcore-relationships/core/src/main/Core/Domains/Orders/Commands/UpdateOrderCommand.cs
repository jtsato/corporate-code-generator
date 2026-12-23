namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

public sealed record UpdateOrderCommand
{
    public Guid? Id { get; init; }
    public decimal? Total { get; init; }
    public Guid? BillingCustomerId { get; init; }
    public Guid? ShippingCustomerId { get; init; }
    public Guid? RegionId { get; init; }
}
