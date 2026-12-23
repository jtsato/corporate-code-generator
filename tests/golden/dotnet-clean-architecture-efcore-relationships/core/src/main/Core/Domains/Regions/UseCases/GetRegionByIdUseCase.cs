using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class GetRegionByIdUseCase : IGetRegionByIdUseCase
{
    private readonly IGetRegionByIdGateway gateway;

    public GetRegionByIdUseCase(IGetRegionByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Region> ExecuteAsync(GetRegionByIdQuery query, CancellationToken cancellationToken)
    {
        GetRegionByIdQueryValidator.Validate(query);

        var entity = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);

        return entity ?? throw new NotFoundException("region.not-found", "Region was not found.");
    }
}
