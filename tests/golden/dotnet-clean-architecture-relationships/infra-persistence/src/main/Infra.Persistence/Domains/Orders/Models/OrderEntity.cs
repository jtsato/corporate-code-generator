namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Models;

public sealed record OrderEntity
{
    public required Guid Id { get; init; }
    public required decimal Total { get; init; }
    public required string Status { get; init; }
    public required Guid CustomerId { get; init; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
