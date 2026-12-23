namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

public sealed record PatchOrderCommand
{
    public Guid? Id { get; init; }

    public decimal? Total { get; init; }

    public bool TotalProvided { get; init; }

    public Guid? BillingCustomerId { get; init; }

    public bool BillingCustomerIdProvided { get; init; }

    public Guid? ShippingCustomerId { get; init; }

    public bool ShippingCustomerIdProvided { get; init; }

    public Guid? RegionId { get; init; }

    public bool RegionIdProvided { get; init; }
}
