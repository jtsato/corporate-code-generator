using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;

namespace Io.Example.Diamond.Core.Domains.Regions.UseCases;

public sealed class GetDeletedRegionByIdUseCase : IGetDeletedRegionByIdUseCase
{
    private readonly IGetDeletedRegionByIdGateway gateway;

    public GetDeletedRegionByIdUseCase(IGetDeletedRegionByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<RegionTombstone> ExecuteAsync(GetDeletedRegionByIdQuery query, CancellationToken cancellationToken)
    {
        GetDeletedRegionByIdQueryValidator.Validate(query);

        var tombstone = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);
        return tombstone ?? throw new NotFoundException("region.not-found", "Region was not found.");
    }
}
