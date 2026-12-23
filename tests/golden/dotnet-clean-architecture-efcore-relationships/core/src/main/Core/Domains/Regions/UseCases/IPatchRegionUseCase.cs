using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface IPatchRegionUseCase
{
    Task<Region> ExecuteAsync(PatchRegionCommand command, CancellationToken cancellationToken);
}
