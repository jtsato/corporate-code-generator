using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public sealed class PatchCustomerUseCase : IPatchCustomerUseCase
{
    private readonly IGetCustomerByIdGateway getByIdGateway;

    private readonly IUpdateCustomerGateway updateGateway;

    public PatchCustomerUseCase(IGetCustomerByIdGateway getByIdGateway, IUpdateCustomerGateway updateGateway)
    {
        this.getByIdGateway = getByIdGateway;
        this.updateGateway = updateGateway;
    }

    public async Task<Customer> ExecuteAsync(PatchCustomerCommand command, CancellationToken cancellationToken)
    {
        PatchCustomerCommandValidator.Validate(command);

        var current = await getByIdGateway.ExecuteAsync(command.Id!.Value, cancellationToken)
            ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
        var merged = current with
        {
            Name = command.NameProvided ? command.Name! : current.Name,
            Email = command.EmailProvided ? command.Email! : current.Email,
        };
        var updated = await updateGateway.ExecuteAsync(merged, cancellationToken);

        return updated ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
