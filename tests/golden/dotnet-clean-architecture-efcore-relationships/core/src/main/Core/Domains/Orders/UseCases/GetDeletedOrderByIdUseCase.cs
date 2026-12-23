using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public sealed class GetDeletedOrderByIdUseCase : IGetDeletedOrderByIdUseCase
{
    private readonly IGetDeletedOrderByIdGateway gateway;

    public GetDeletedOrderByIdUseCase(IGetDeletedOrderByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<OrderTombstone> ExecuteAsync(GetDeletedOrderByIdQuery query, CancellationToken cancellationToken)
    {
        GetDeletedOrderByIdQueryValidator.Validate(query);

        var tombstone = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);
        return tombstone ?? throw new NotFoundException("order.not-found", "Order was not found.");
    }
}
