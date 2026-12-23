using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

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
            Status = command.Status!,
            CustomerId = command.CustomerId!.Value,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
