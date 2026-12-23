using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IGetOrderPageUseCase
{
    Task<PageResult<Order>> ExecuteAsync(GetOrderPageQuery query, CancellationToken cancellationToken);
}
