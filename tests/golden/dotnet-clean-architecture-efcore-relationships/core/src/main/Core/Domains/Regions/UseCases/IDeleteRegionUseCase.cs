using Io.Example.Diamond.Core.Domains.Regions.Commands;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public interface IDeleteRegionUseCase
{
    Task ExecuteAsync(DeleteRegionCommand command, CancellationToken cancellationToken);
}
