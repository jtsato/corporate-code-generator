using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public sealed class UpdateOrderUseCase : IUpdateOrderUseCase
{
    private readonly IUpdateOrderGateway gateway;

    public UpdateOrderUseCase(IUpdateOrderGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Order> ExecuteAsync(UpdateOrderCommand command, CancellationToken cancellationToken)
    {
        UpdateOrderCommandValidator.Validate(command);

        var entity = new Order
        {
            Id = command.Id!.Value,
            Total = command.Total!.Value,
            BillingCustomerId = command.BillingCustomerId!.Value,
            ShippingCustomerId = command.ShippingCustomerId,
            RegionId = command.RegionId,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("order.not-found", "Order was not found.");
    }
}
