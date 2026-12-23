using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public sealed class DeleteOrderUseCase : IDeleteOrderUseCase
{
    private readonly IDeleteOrderGateway gateway;

    public DeleteOrderUseCase(IDeleteOrderGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(DeleteOrderCommand command, CancellationToken cancellationToken)
    {
        DeleteOrderCommandValidator.Validate(command);

        var deleted = await gateway.ExecuteAsync(command.Id!.Value, cancellationToken);

        if (!deleted)
        {
            throw new NotFoundException("order.not-found", "Order was not found.");
        }
    }
}
