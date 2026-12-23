namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

public sealed record GetDeletedOrderByIdQuery
{
    public Guid? Id { get; init; }
}
