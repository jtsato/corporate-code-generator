namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

public sealed record GetCustomerByIdQuery
{
    public Guid? Id { get; init; }
}
