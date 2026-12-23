using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class GetRegionPageProvider : IGetRegionPageGateway
{
    private readonly RegionRepository repository;

    public GetRegionPageProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<Region>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var found = await repository.FindPageAsync(page, filter, cancellationToken);

        return new PageResult<Region>([.. found.Items.Select(RegionMapper.ToModel)], found.Page, found.Size, found.TotalItems);
    }
}
