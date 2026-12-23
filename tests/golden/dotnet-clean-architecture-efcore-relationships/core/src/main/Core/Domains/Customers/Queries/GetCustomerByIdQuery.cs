namespace Io.Example.Diamond.Core.Domains.Customers.Queries;

public sealed record GetCustomerByIdQuery
{
    public Guid? Id { get; init; }
}
