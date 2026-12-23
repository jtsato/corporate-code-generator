using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.EntryPoints;
using Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Regions.EntryPoints;

/// <summary>
/// Stands in for every gateway of the entity, over a list, and starts a host that serves all of its endpoints.
/// </summary>
internal sealed class FakeRegionGateway : ICreateRegionGateway, IGetRegionByIdGateway, IGetRegionPageGateway, IUpdateRegionGateway, IDeleteRegionGateway
{
    public List<Region> Stored { get; } = [];

    public List<PageRequest> ReceivedPages { get; } = [];

    public List<FilterExpression> ReceivedFilters { get; } = [];

    public Task<WebApiTestHost> StartAsync() =>
        WebApiTestHost.StartAsync(
            services =>
            {
                services.AddSingleton<ICreateRegionUseCase>(new CreateRegionUseCase(this));
                services.AddSingleton<IGetRegionByIdUseCase>(new GetRegionByIdUseCase(this));
                services.AddSingleton<IGetRegionPageUseCase>(new GetRegionPageUseCase(this));
                services.AddSingleton<IUpdateRegionUseCase>(new UpdateRegionUseCase(this));
                services.AddSingleton<IPatchRegionUseCase>(new PatchRegionUseCase(this, this));
                services.AddSingleton<IDeleteRegionUseCase>(new DeleteRegionUseCase(this));
            },
            endpoints => endpoints.MapRegionEndpoints());

    Task<Region> ICreateRegionGateway.ExecuteAsync(Region entity, CancellationToken cancellationToken)
    {
        Stored.Add(entity);

        return Task.FromResult(entity);
    }

    Task<Region?> IGetRegionByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.Find(entity => entity.Id == id));
    }

    Task<PageResult<Region>> IGetRegionPageGateway.ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ReceivedPages.Add(page);
        ReceivedFilters.Add(filter);

        return Task.FromResult(new PageResult<Region>([.. Stored], page.Page, page.Size, Stored.Count));
    }

    Task<Region?> IUpdateRegionGateway.ExecuteAsync(Region entity, CancellationToken cancellationToken)
    {
        var index = Stored.FindIndex(stored => stored.Id == entity.Id);

        if (index < 0)
        {
            return Task.FromResult<Region?>(null);
        }

        Stored[index] = entity;

        return Task.FromResult<Region?>(entity);
    }

    Task<bool> IDeleteRegionGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.RemoveAll(stored => stored.Id == id) > 0);
    }
}
