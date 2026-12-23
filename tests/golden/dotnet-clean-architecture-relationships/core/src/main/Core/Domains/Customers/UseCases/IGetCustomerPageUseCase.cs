using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

public interface IGetCustomerPageUseCase
{
    Task<PageResult<Customer>> ExecuteAsync(GetCustomerPageQuery query, CancellationToken cancellationToken);
}
