using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IGetDeletedCustomerPageUseCase
{
    Task<PageResult<CustomerTombstone>> ExecuteAsync(GetDeletedCustomerPageQuery query, CancellationToken cancellationToken);
}
