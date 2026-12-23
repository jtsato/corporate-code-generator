using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IGetDeletedOrderPageUseCase
{
    Task<PageResult<OrderTombstone>> ExecuteAsync(GetDeletedOrderPageQuery query, CancellationToken cancellationToken);
}
