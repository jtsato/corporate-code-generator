namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

public sealed record UpdateOrderCommand
{
    public Guid? Id { get; init; }
    public decimal? Total { get; init; }
    public string? Status { get; init; }
    public Guid? CustomerId { get; init; }
}
