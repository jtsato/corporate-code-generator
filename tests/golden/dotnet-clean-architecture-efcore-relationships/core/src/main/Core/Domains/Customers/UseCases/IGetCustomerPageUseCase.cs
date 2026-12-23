using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

public interface IGetCustomerPageUseCase
{
    Task<PageResult<Customer>> ExecuteAsync(GetCustomerPageQuery query, CancellationToken cancellationToken);
}
