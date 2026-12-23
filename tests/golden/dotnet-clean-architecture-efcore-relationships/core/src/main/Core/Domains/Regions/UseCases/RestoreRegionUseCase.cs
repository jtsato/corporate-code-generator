using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class RestoreRegionUseCase : IRestoreRegionUseCase
{
    private readonly IRestoreRegionGateway gateway;

    public RestoreRegionUseCase(IRestoreRegionGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task ExecuteAsync(RestoreRegionCommand command, CancellationToken cancellationToken)
    {
        RestoreRegionCommandValidator.Validate(command);

        if (!await gateway.ExecuteAsync(command.Id!.Value, cancellationToken))
        {
            throw new NotFoundException("region.not-found", "Region was not found.");
        }
    }
}
