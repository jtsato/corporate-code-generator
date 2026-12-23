using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class CreateCustomerUseCase : ICreateCustomerUseCase
{
    private readonly ICreateCustomerGateway gateway;

    public CreateCustomerUseCase(ICreateCustomerGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Customer> ExecuteAsync(CreateCustomerCommand command, CancellationToken cancellationToken)
    {
        CreateCustomerCommandValidator.Validate(command);

        var entity = new Customer
        {
            Id = command.Id!.Value,
            Name = command.Name!,
            Email = command.Email!,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
