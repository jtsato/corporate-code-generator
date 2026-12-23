using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface ICreateRegionUseCase
{
    Task<Region> ExecuteAsync(CreateRegionCommand command, CancellationToken cancellationToken);
}
