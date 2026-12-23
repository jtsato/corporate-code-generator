using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;

namespace Io.Example.Diamond.Core.Domains.Customers.UseCases;

/// <summary>
/// Lists the Customer records of one Region. The parent is read first, so a missing or deleted one is
/// reported as not found instead of as an empty page.
/// </summary>
public sealed class GetCustomerPageByRegionUseCase : IGetCustomerPageByRegionUseCase
{
    private readonly IGetRegionByIdUseCase getParentUseCase;

    private readonly IGetCustomerPageUseCase getPageUseCase;

    public GetCustomerPageByRegionUseCase(IGetRegionByIdUseCase getParentUseCase, IGetCustomerPageUseCase getPageUseCase)
    {
        this.getParentUseCase = getParentUseCase;
        this.getPageUseCase = getPageUseCase;
    }

    public async Task<PageResult<Customer>> ExecuteAsync(GetCustomerPageByRegionQuery query, CancellationToken cancellationToken)
    {
        GetCustomerPageByRegionQueryValidator.Validate(query);

        await getParentUseCase.ExecuteAsync(new GetRegionByIdQuery { Id = query.RegionId }, cancellationToken);

        // The parent condition goes last, so a rejected filter keeps the position the caller gave it.
        var ofParent = new FilterCondition("regionId", FilterOperator.Equal, [query.RegionId!.Value]);
        var filter = new FilterExpression([.. (query.Filter ?? FilterExpression.Empty).Conditions, ofParent]);
        var pageQuery = new GetCustomerPageQuery { Page = query.Page, Size = query.Size, Filter = filter, Sort = query.Sort };

        return await getPageUseCase.ExecuteAsync(pageQuery, cancellationToken);
    }
}
