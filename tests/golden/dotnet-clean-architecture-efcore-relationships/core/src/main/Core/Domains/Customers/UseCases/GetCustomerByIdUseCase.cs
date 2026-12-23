using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class GetCustomerByIdUseCase : IGetCustomerByIdUseCase
{
    private readonly IGetCustomerByIdGateway gateway;

    public GetCustomerByIdUseCase(IGetCustomerByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Customer> ExecuteAsync(GetCustomerByIdQuery query, CancellationToken cancellationToken)
    {
        GetCustomerByIdQueryValidator.Validate(query);

        var entity = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);

        return entity ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
