using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class RestoreCustomerUseCase : IRestoreCustomerUseCase
{
    private readonly IRestoreCustomerGateway gateway;

    public RestoreCustomerUseCase(IRestoreCustomerGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(RestoreCustomerCommand command, CancellationToken cancellationToken)
    {
        RestoreCustomerCommandValidator.Validate(command);

        if (!await gateway.ExecuteAsync(command.Id!.Value, cancellationToken))
        {
            throw new NotFoundException("customer.not-found", "Customer was not found.");
        }
    }
}
