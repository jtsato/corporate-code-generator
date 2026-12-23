using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IGetDeletedOrderPageUseCase
{
    Task<PageResult<OrderTombstone>> ExecuteAsync(GetDeletedOrderPageQuery query, CancellationToken cancellationToken);
}
