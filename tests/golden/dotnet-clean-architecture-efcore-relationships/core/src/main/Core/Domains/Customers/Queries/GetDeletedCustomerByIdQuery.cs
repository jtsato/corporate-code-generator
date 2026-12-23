namespace Io.Example.Diamond.Core.Domains.Customers.Queries;

public sealed record GetDeletedCustomerByIdQuery
{
    public Guid? Id { get; init; }
}
