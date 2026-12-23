using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public sealed class RestoreOrderUseCase : IRestoreOrderUseCase
{
    private readonly IRestoreOrderGateway gateway;

    public RestoreOrderUseCase(IRestoreOrderGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(RestoreOrderCommand command, CancellationToken cancellationToken)
    {
        RestoreOrderCommandValidator.Validate(command);

        if (!await gateway.ExecuteAsync(command.Id!.Value, cancellationToken))
        {
            throw new NotFoundException("order.not-found", "Order was not found.");
        }
    }
}
