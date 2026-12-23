using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class GetDeletedCustomerByIdUseCase : IGetDeletedCustomerByIdUseCase
{
    private readonly IGetDeletedCustomerByIdGateway gateway;

    public GetDeletedCustomerByIdUseCase(IGetDeletedCustomerByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<CustomerTombstone> ExecuteAsync(GetDeletedCustomerByIdQuery query, CancellationToken cancellationToken)
    {
        GetDeletedCustomerByIdQueryValidator.Validate(query);

        var tombstone = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);
        return tombstone ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
