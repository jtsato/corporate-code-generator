using Io.Example.Diamond.Core.Domains.Regions.Commands;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface IRestoreRegionUseCase
{
    Task ExecuteAsync(RestoreRegionCommand command, CancellationToken cancellationToken);
}
