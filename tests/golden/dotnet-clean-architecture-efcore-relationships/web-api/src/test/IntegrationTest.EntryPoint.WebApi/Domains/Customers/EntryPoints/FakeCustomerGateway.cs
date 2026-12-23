using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.EntryPoints;
using Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Customers.EntryPoints;

/// <summary>
/// Stands in for every gateway of the entity, over a list, and starts a host that serves all of its endpoints.
/// </summary>
internal sealed class FakeCustomerGateway : ICreateCustomerGateway, IGetCustomerByIdGateway, IGetCustomerPageGateway, IUpdateCustomerGateway, IDeleteCustomerGateway
{
    public List<Customer> Stored { get; } = [];

    public List<PageRequest> ReceivedPages { get; } = [];

    public List<FilterExpression> ReceivedFilters { get; } = [];

    public Task<WebApiTestHost> StartAsync() =>
        WebApiTestHost.StartAsync(
            services =>
            {
                services.AddSingleton<ICreateCustomerUseCase>(new CreateCustomerUseCase(this, new FixedClock()));
                services.AddSingleton<IGetCustomerByIdUseCase>(new GetCustomerByIdUseCase(this));
                services.AddSingleton<IGetCustomerPageUseCase>(new GetCustomerPageUseCase(this));
                services.AddSingleton<IUpdateCustomerUseCase>(new UpdateCustomerUseCase(this, new FixedClock()));
                services.AddSingleton<IPatchCustomerUseCase>(new PatchCustomerUseCase(this, this, new FixedClock()));
                services.AddSingleton<IDeleteCustomerUseCase>(new DeleteCustomerUseCase(this));
            },
            endpoints => endpoints.MapCustomerEndpoints());

    Task<Customer> ICreateCustomerGateway.ExecuteAsync(Customer entity, CancellationToken cancellationToken)
    {
        Stored.Add(entity);

        return Task.FromResult(entity);
    }

    Task<Customer?> IGetCustomerByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.Find(entity => entity.Id == id));
    }

    Task<PageResult<Customer>> IGetCustomerPageGateway.ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ReceivedPages.Add(page);
        ReceivedFilters.Add(filter);

        return Task.FromResult(new PageResult<Customer>([.. Stored], page.Page, page.Size, Stored.Count));
    }

    Task<Customer?> IUpdateCustomerGateway.ExecuteAsync(Customer entity, CancellationToken cancellationToken)
    {
        var index = Stored.FindIndex(stored => stored.Id == entity.Id);

        if (index < 0)
        {
            return Task.FromResult<Customer?>(null);
        }

        Stored[index] = entity with { CreatedAt = Stored[index].CreatedAt };

        return Task.FromResult<Customer?>(Stored[index]);
    }

    Task<bool> IDeleteCustomerGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.RemoveAll(stored => stored.Id == id) > 0);
    }
    private sealed class FixedClock : IClock
    {
        public DateTimeOffset GetUtcNow() => new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
    }
}
