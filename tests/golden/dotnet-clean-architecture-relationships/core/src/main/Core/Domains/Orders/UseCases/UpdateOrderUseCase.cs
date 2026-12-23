using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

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
            Status = command.Status!,
            CustomerId = command.CustomerId!.Value,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("order.not-found", "Order was not found.");
    }
}
