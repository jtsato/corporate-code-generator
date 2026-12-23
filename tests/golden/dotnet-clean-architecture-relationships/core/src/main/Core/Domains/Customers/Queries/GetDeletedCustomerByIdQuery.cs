namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

public sealed record GetDeletedCustomerByIdQuery
{
    public Guid? Id { get; init; }
}
