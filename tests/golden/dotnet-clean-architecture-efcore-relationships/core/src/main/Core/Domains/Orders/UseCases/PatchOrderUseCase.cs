using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public sealed class PatchOrderUseCase : IPatchOrderUseCase
{
    private readonly IGetOrderByIdGateway getByIdGateway;

    private readonly IUpdateOrderGateway updateGateway;

    public PatchOrderUseCase(IGetOrderByIdGateway getByIdGateway, IUpdateOrderGateway updateGateway)
    {
        this.getByIdGateway = getByIdGateway;
        this.updateGateway = updateGateway;
    }

    public async Task<Order> ExecuteAsync(PatchOrderCommand command, CancellationToken cancellationToken)
    {
        PatchOrderCommandValidator.Validate(command);

        var current = await getByIdGateway.ExecuteAsync(command.Id!.Value, cancellationToken)
            ?? throw new NotFoundException("order.not-found", "Order was not found.");
        var merged = current with
        {
            Total = command.TotalProvided ? command.Total!.Value : current.Total,
            BillingCustomerId = command.BillingCustomerIdProvided ? command.BillingCustomerId!.Value : current.BillingCustomerId,
            ShippingCustomerId = command.ShippingCustomerIdProvided ? command.ShippingCustomerId : current.ShippingCustomerId,
            RegionId = command.RegionIdProvided ? command.RegionId : current.RegionId,
        };
        var updated = await updateGateway.ExecuteAsync(merged, cancellationToken);

        return updated ?? throw new NotFoundException("order.not-found", "Order was not found.");
    }
}
