using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class CreateRegionUseCase : ICreateRegionUseCase
{
    private readonly ICreateRegionGateway gateway;

    public CreateRegionUseCase(ICreateRegionGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Region> ExecuteAsync(CreateRegionCommand command, CancellationToken cancellationToken)
    {
        CreateRegionCommandValidator.Validate(command);

        var entity = new Region
        {
            Id = command.Id!.Value,
            Name = command.Name!,
        };

        return await gateway.ExecuteAsync(entity, cancellationToken);
    }
}
