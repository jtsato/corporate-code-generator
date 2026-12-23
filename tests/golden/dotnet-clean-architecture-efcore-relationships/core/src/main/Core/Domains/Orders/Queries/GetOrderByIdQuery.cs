namespace Io.Example.Diamond.Core.Domains.Orders.Queries;

public sealed record GetOrderByIdQuery
{
    public Guid? Id { get; init; }
}
