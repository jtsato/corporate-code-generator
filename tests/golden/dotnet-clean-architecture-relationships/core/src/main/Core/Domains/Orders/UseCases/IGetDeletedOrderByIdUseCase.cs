using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IGetDeletedOrderByIdUseCase
{
    Task<OrderTombstone> ExecuteAsync(GetDeletedOrderByIdQuery query, CancellationToken cancellationToken);
}
