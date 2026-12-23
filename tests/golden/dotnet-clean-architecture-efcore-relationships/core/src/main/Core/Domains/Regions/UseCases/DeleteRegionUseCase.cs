using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class DeleteRegionUseCase : IDeleteRegionUseCase
{
    private readonly IDeleteRegionGateway gateway;

    public DeleteRegionUseCase(IDeleteRegionGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(DeleteRegionCommand command, CancellationToken cancellationToken)
    {
        DeleteRegionCommandValidator.Validate(command);

        var deleted = await gateway.ExecuteAsync(command.Id!.Value, cancellationToken);

        if (!deleted)
        {
            throw new NotFoundException("region.not-found", "Region was not found.");
        }
    }
}
