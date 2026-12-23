using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface IGetRegionByIdUseCase
{
    Task<Region> ExecuteAsync(GetRegionByIdQuery query, CancellationToken cancellationToken);
}
