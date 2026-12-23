using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;

public interface IGetDeletedCustomerPageGateway
{
    Task<PageResult<CustomerTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
