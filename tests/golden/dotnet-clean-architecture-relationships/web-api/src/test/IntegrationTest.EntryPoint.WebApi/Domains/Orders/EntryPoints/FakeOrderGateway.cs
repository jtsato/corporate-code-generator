using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.EntryPoints;
using Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

/// <summary>
/// Stands in for every gateway of the entity, over a list, and starts a host that serves all of its endpoints.
/// </summary>
internal sealed class FakeOrderGateway : ICreateOrderGateway, IGetOrderByIdGateway, IGetOrderPageGateway, IUpdateOrderGateway, IDeleteOrderGateway
{
    public List<Order> Stored { get; } = [];

    public List<PageRequest> ReceivedPages { get; } = [];

    public List<FilterExpression> ReceivedFilters { get; } = [];

    public Task<WebApiTestHost> StartAsync() =>
        WebApiTestHost.StartAsync(
            services =>
            {
                services.AddSingleton<ICreateOrderUseCase>(new CreateOrderUseCase(this));
                services.AddSingleton<IGetOrderByIdUseCase>(new GetOrderByIdUseCase(this));
                services.AddSingleton<IGetOrderPageUseCase>(new GetOrderPageUseCase(this));
                services.AddSingleton<IUpdateOrderUseCase>(new UpdateOrderUseCase(this));
                services.AddSingleton<IPatchOrderUseCase>(new PatchOrderUseCase(this, this));
                services.AddSingleton<IDeleteOrderUseCase>(new DeleteOrderUseCase(this));
            },
            endpoints => endpoints.MapOrderEndpoints());

    Task<Order> ICreateOrderGateway.ExecuteAsync(Order entity, CancellationToken cancellationToken)
    {
        Stored.Add(entity);

        return Task.FromResult(entity);
    }

    Task<Order?> IGetOrderByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.Find(entity => entity.Id == id));
    }

    Task<PageResult<Order>> IGetOrderPageGateway.ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ReceivedPages.Add(page);
        ReceivedFilters.Add(filter);

        return Task.FromResult(new PageResult<Order>([.. Stored], page.Page, page.Size, Stored.Count));
    }

    Task<Order?> IUpdateOrderGateway.ExecuteAsync(Order entity, CancellationToken cancellationToken)
    {
        var index = Stored.FindIndex(stored => stored.Id == entity.Id);

        if (index < 0)
        {
            return Task.FromResult<Order?>(null);
        }

        Stored[index] = entity;

        return Task.FromResult<Order?>(entity);
    }

    Task<bool> IDeleteOrderGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.RemoveAll(stored => stored.Id == id) > 0);
    }
}
