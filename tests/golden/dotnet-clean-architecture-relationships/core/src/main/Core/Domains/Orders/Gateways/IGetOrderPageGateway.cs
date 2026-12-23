using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;

public interface IGetOrderPageGateway
{
    Task<PageResult<Order>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
