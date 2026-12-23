using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Mappers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;

public sealed class GetDeletedRegionPageProvider : IGetDeletedRegionPageGateway
{
    private readonly RegionRepository repository;

    public GetDeletedRegionPageProvider(RegionRepository repository)
    {
        this.repository = repository;
    }

    public async Task<PageResult<RegionTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        var result = await repository.FindDeletedPageAsync(page, filter, cancellationToken);
        return new PageResult<RegionTombstone>(result.Items.Select(RegionMapper.ToTombstone).ToList(), result.Page, result.Size, result.TotalItems);
    }
}
