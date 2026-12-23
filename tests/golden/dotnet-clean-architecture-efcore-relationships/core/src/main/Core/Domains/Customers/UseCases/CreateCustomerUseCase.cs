using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;using Io.Example.Diamond.Core.Commons.Time;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public sealed class CreateCustomerUseCase : ICreateCustomerUseCase
{
    private readonly ICreateCustomerGateway gateway;    private readonly IClock clock;

    public CreateCustomerUseCase(ICreateCustomerGateway gateway, IClock clock)
    {
        this.gateway = gateway;        this.clock = clock;
    }

    public async Task<Customer> ExecuteAsync(CreateCustomerCommand command, CancellationToken cancellationToken)
    {
        CreateCustomerCommandValidator.Validate(command);        var now = clock.GetUtcNow();

        var entity = new Customer
        {
            Id = command.Id!.Value,
            Name = command.Name!,
            RegionId = command.RegionId!.Value,            CreatedAt = now,
            UpdatedAt = now,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
