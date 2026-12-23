using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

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
