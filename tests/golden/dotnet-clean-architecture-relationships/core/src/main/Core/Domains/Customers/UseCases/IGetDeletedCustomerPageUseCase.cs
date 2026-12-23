using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IGetDeletedCustomerPageUseCase
{
    Task<PageResult<CustomerTombstone>> ExecuteAsync(GetDeletedCustomerPageQuery query, CancellationToken cancellationToken);
}
