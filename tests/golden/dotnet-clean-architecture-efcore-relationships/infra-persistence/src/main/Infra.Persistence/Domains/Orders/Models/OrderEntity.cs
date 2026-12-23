namespace Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;

public sealed record OrderEntity
{
    public required Guid Id { get; init; }
    public required decimal Total { get; init; }
    public required Guid BillingCustomerId { get; init; }
    public Guid? ShippingCustomerId { get; init; }
    public Guid? RegionId { get; init; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
