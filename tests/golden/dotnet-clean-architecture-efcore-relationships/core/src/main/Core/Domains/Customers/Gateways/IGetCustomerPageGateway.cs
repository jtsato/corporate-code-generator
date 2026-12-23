using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;

namespace Io.Example.Diamond.Core.Domains.Customers.Gateways;

public interface IGetCustomerPageGateway
{
    Task<PageResult<Customer>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
