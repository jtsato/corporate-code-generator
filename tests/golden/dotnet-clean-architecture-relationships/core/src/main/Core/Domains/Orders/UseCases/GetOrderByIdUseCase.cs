using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public sealed class GetOrderByIdUseCase : IGetOrderByIdUseCase
{
    private readonly IGetOrderByIdGateway gateway;

    public GetOrderByIdUseCase(IGetOrderByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Order> ExecuteAsync(GetOrderByIdQuery query, CancellationToken cancellationToken)
    {
        GetOrderByIdQueryValidator.Validate(query);

        var entity = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);

        return entity ?? throw new NotFoundException("order.not-found", "Order was not found.");
    }
}
