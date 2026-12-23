using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface IGetDeletedRegionPageUseCase
{
    Task<PageResult<RegionTombstone>> ExecuteAsync(GetDeletedRegionPageQuery query, CancellationToken cancellationToken);
}
