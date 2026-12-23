using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IGetDeletedOrderByIdUseCase
{
    Task<OrderTombstone> ExecuteAsync(GetDeletedOrderByIdQuery query, CancellationToken cancellationToken);
}
