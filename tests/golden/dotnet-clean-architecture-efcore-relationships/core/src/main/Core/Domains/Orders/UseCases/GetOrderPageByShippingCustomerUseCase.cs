using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

/// <summary>
/// Lists the Order records of one Customer. The parent is read first, so a missing or deleted one is
/// reported as not found instead of as an empty page.
/// </summary>
public sealed class GetOrderPageByShippingCustomerUseCase : IGetOrderPageByShippingCustomerUseCase
{
    private readonly IGetCustomerByIdUseCase getParentUseCase;

    private readonly IGetOrderPageUseCase getPageUseCase;

    public GetOrderPageByShippingCustomerUseCase(IGetCustomerByIdUseCase getParentUseCase, IGetOrderPageUseCase getPageUseCase)
    {
        this.getParentUseCase = getParentUseCase;
        this.getPageUseCase = getPageUseCase;
    }

    public async Task<PageResult<Order>> ExecuteAsync(GetOrderPageByShippingCustomerQuery query, CancellationToken cancellationToken)
    {
        GetOrderPageByShippingCustomerQueryValidator.Validate(query);

        await getParentUseCase.ExecuteAsync(new GetCustomerByIdQuery { Id = query.ShippingCustomerId }, cancellationToken);

        // The parent condition goes last, so a rejected filter keeps the position the caller gave it.
        var ofParent = new FilterCondition("shippingCustomerId", FilterOperator.Equal, [query.ShippingCustomerId!.Value]);
        var filter = new FilterExpression([.. (query.Filter ?? FilterExpression.Empty).Conditions, ofParent]);
        var pageQuery = new GetOrderPageQuery { Page = query.Page, Size = query.Size, Filter = filter, Sort = query.Sort };

        return await getPageUseCase.ExecuteAsync(pageQuery, cancellationToken);
    }
}
