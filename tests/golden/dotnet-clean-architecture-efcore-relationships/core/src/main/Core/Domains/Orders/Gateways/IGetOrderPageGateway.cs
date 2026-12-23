using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;

namespace Io.Example.Diamond.Core.Domains.Orders.Gateways;

public interface IGetOrderPageGateway
{
    Task<PageResult<Order>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
