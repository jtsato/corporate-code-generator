using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;using Io.Example.Diamond.Core.Commons.Time;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class UpdateCustomerUseCase : IUpdateCustomerUseCase
{
    private readonly IUpdateCustomerGateway gateway;    private readonly IClock clock;

    public UpdateCustomerUseCase(IUpdateCustomerGateway gateway, IClock clock)
    {
        this.gateway = gateway;        this.clock = clock;
    }

    public async Task<Customer> ExecuteAsync(UpdateCustomerCommand command, CancellationToken cancellationToken)
    {
        UpdateCustomerCommandValidator.Validate(command);        var updatedAt = clock.GetUtcNow();

        var entity = new Customer
        {
            Id = command.Id!.Value,
            Name = command.Name!,
            RegionId = command.RegionId!.Value,            CreatedAt = null,
            UpdatedAt = updatedAt,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("customer.not-found", "Customer was not found.");
    }
}
