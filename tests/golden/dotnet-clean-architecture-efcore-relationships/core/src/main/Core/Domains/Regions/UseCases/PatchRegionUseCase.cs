using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class PatchRegionUseCase : IPatchRegionUseCase
{
    private readonly IGetRegionByIdGateway getByIdGateway;

    private readonly IUpdateRegionGateway updateGateway;

    public PatchRegionUseCase(IGetRegionByIdGateway getByIdGateway, IUpdateRegionGateway updateGateway)
    {
        this.getByIdGateway = getByIdGateway;
        this.updateGateway = updateGateway;
    }

    public async Task<Region> ExecuteAsync(PatchRegionCommand command, CancellationToken cancellationToken)
    {
        PatchRegionCommandValidator.Validate(command);

        var current = await getByIdGateway.ExecuteAsync(command.Id!.Value, cancellationToken)
            ?? throw new NotFoundException("region.not-found", "Region was not found.");
        var merged = current with
        {
            Name = command.NameProvided ? command.Name! : current.Name,
        };
        var updated = await updateGateway.ExecuteAsync(merged, cancellationToken);

        return updated ?? throw new NotFoundException("region.not-found", "Region was not found.");
    }
}
