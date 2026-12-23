using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

/// <summary>
/// Lists the Order records of one Customer. The parent is read first, so a missing or deleted one is
/// reported as not found instead of as an empty page.
/// </summary>
public sealed class GetOrderPageByCustomerUseCase : IGetOrderPageByCustomerUseCase
{
    private readonly IGetCustomerByIdUseCase getParentUseCase;

    private readonly IGetOrderPageUseCase getPageUseCase;

    public GetOrderPageByCustomerUseCase(IGetCustomerByIdUseCase getParentUseCase, IGetOrderPageUseCase getPageUseCase)
    {
        this.getParentUseCase = getParentUseCase;
        this.getPageUseCase = getPageUseCase;
    }

    public async Task<PageResult<Order>> ExecuteAsync(GetOrderPageByCustomerQuery query, CancellationToken cancellationToken)
    {
        GetOrderPageByCustomerQueryValidator.Validate(query);

        await getParentUseCase.ExecuteAsync(new GetCustomerByIdQuery { Id = query.CustomerId }, cancellationToken);

        // The parent condition goes last, so a rejected filter keeps the position the caller gave it.
        var ofParent = new FilterCondition("customerId", FilterOperator.Equal, [query.CustomerId!.Value]);
        var filter = new FilterExpression([.. (query.Filter ?? FilterExpression.Empty).Conditions, ofParent]);
        var pageQuery = new GetOrderPageQuery { Page = query.Page, Size = query.Size, Filter = filter, Sort = query.Sort };

        return await getPageUseCase.ExecuteAsync(pageQuery, cancellationToken);
    }
}
