using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public sealed class CreateOrderUseCase : ICreateOrderUseCase
{
    private readonly ICreateOrderGateway gateway;

    public CreateOrderUseCase(ICreateOrderGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Order> ExecuteAsync(CreateOrderCommand command, CancellationToken cancellationToken)
    {
        CreateOrderCommandValidator.Validate(command);

        var entity = new Order
        {
            Id = command.Id!.Value,
            Total = command.Total!.Value,
            BillingCustomerId = command.BillingCustomerId!.Value,
            ShippingCustomerId = command.ShippingCustomerId,
            RegionId = command.RegionId,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
