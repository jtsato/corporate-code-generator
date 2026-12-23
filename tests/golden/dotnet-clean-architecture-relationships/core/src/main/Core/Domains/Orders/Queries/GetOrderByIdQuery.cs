namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

public sealed record GetOrderByIdQuery
{
    public Guid? Id { get; init; }
}
