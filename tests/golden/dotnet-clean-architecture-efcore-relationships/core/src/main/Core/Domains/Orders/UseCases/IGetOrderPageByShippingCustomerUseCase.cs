using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IGetOrderPageByShippingCustomerUseCase
{
    Task<PageResult<Order>> ExecuteAsync(GetOrderPageByShippingCustomerQuery query, CancellationToken cancellationToken);
}
