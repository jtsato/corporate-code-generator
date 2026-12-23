using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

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
