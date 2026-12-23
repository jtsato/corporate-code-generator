using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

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
