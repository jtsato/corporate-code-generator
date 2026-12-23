using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.Gateways;

public interface IGetDeletedRegionPageGateway
{
    Task<PageResult<RegionTombstone>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken);
}
