using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class UpdateRegionUseCase : IUpdateRegionUseCase
{
    private readonly IUpdateRegionGateway gateway;

    public UpdateRegionUseCase(IUpdateRegionGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Region> ExecuteAsync(UpdateRegionCommand command, CancellationToken cancellationToken)
    {
        UpdateRegionCommandValidator.Validate(command);

        var entity = new Region
        {
            Id = command.Id!.Value,
            Name = command.Name!,
        };
        var updated = await gateway.ExecuteAsync(entity, cancellationToken);

        return updated ?? throw new NotFoundException("region.not-found", "Region was not found.");
    }
}
