using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class DeleteCustomerUseCase : IDeleteCustomerUseCase
{
    private readonly IDeleteCustomerGateway gateway;

    public DeleteCustomerUseCase(IDeleteCustomerGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(DeleteCustomerCommand command, CancellationToken cancellationToken)
    {
        DeleteCustomerCommandValidator.Validate(command);

        var deleted = await gateway.ExecuteAsync(command.Id!.Value, cancellationToken);

        if (!deleted)
        {
            throw new NotFoundException("customer.not-found", "Customer was not found.");
        }
    }
}
