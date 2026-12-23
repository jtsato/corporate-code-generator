using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class GetRegionPageUseCase : IGetRegionPageUseCase
{
    private readonly IGetRegionPageGateway gateway;

    public GetRegionPageUseCase(IGetRegionPageGateway gateway)
    {
        this.gateway = gateway;
    }

    public Task<PageResult<Region>> ExecuteAsync(GetRegionPageQuery query, CancellationToken cancellationToken)
    {
        GetRegionPageQueryValidator.Validate(query);

        var page = new PageRequest(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize, query.Sort);

        return gateway.ExecuteAsync(page, query.Filter ?? FilterExpression.Empty, cancellationToken);
    }
}
