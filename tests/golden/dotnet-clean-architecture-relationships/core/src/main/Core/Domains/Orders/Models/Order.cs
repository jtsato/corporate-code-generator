namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

public sealed record Order
{
    public required Guid Id { get; init; }
    public required decimal Total { get; init; }
    public required string Status { get; init; }
    public required Guid CustomerId { get; init; }
}
