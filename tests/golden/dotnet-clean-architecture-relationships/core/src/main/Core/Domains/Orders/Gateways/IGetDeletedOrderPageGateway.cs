using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IGetDeletedOrderPageGateway
{
    Task<PageResult<OrderTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
