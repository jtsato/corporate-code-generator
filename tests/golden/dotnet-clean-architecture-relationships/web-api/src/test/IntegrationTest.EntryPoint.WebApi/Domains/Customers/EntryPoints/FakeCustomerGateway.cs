using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Customers.EntryPoints;
using Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Domains.Customers.EntryPoints;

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
                services.AddSingleton<ICreateCustomerUseCase>(new CreateCustomerUseCase(this));
                services.AddSingleton<IGetCustomerByIdUseCase>(new GetCustomerByIdUseCase(this));
                services.AddSingleton<IGetCustomerPageUseCase>(new GetCustomerPageUseCase(this));
                services.AddSingleton<IUpdateCustomerUseCase>(new UpdateCustomerUseCase(this));
                services.AddSingleton<IPatchCustomerUseCase>(new PatchCustomerUseCase(this, this));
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

        Stored[index] = entity;

        return Task.FromResult<Customer?>(entity);
    }

    Task<bool> IDeleteCustomerGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.RemoveAll(stored => stored.Id == id) > 0);
    }
}
