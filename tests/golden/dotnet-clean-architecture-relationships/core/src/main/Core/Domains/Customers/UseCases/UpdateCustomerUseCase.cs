using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class UpdateCustomerUseCase : IUpdateCustomerUseCase
{
    private readonly IUpdateCustomerGateway gateway;

    public UpdateCustomerUseCase(IUpdateCustomerGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Customer> ExecuteAsync(UpdateCustomerCommand command, CancellationToken cancellationToken)
    {
        UpdateCustomerCommandValidator.Validate(command);

        var entity = new Customer
        {
            Id = command.Id!.Value,
            Name = command.Name!,
            Email = command.Email!,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
