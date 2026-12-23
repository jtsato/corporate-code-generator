namespace Io.Example.Diamond.Core.Domains.Orders.Queries;

public sealed record GetDeletedOrderByIdQuery
{
    public Guid? Id { get; init; }
}
