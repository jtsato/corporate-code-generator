using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;using Io.Example.Diamond.Core.Commons.Time;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class PatchCustomerUseCase : IPatchCustomerUseCase
{
    private readonly IGetCustomerByIdGateway getByIdGateway;

    private readonly IUpdateCustomerGateway updateGateway;    private readonly IClock clock;

    public PatchCustomerUseCase(IGetCustomerByIdGateway getByIdGateway, IUpdateCustomerGateway updateGateway, IClock clock)
    {
        this.getByIdGateway = getByIdGateway;
        this.updateGateway = updateGateway;        this.clock = clock;
    }

    public async Task<Customer> ExecuteAsync(PatchCustomerCommand command, CancellationToken cancellationToken)
    {
        PatchCustomerCommandValidator.Validate(command);        var updatedAt = clock.GetUtcNow();

        var current = await getByIdGateway.ExecuteAsync(command.Id!.Value, cancellationToken)
            ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
        var merged = current with
        {
            Name = command.NameProvided ? command.Name! : current.Name,
            RegionId = command.RegionIdProvided ? command.RegionId!.Value : current.RegionId,            CreatedAt = null,
            UpdatedAt = updatedAt,
        };
        var updated = await updateGateway.ExecuteAsync(merged, cancellationToken);

        return updated ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
