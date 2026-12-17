using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints;
using Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Domains.Wallets.EntryPoints;

/// <summary>
/// Stands in for every gateway of the entity, over a list, and starts a host that serves all of its endpoints.
/// </summary>
internal sealed class FakeWalletGateway : ICreateWalletGateway, IGetWalletByIdGateway, IGetWalletPageGateway, IUpdateWalletGateway, IDeleteWalletGateway
{
    public List<Wallet> Stored { get; } = [];

    public List<PageRequest> ReceivedPages { get; } = [];

    public List<FilterExpression> ReceivedFilters { get; } = [];

    public Task<WebApiTestHost> StartAsync() =>
        WebApiTestHost.StartAsync(
            services =>
            {
                services.AddSingleton<ICreateWalletUseCase>(new CreateWalletUseCase(this));
                services.AddSingleton<IGetWalletByIdUseCase>(new GetWalletByIdUseCase(this));
                services.AddSingleton<IGetWalletPageUseCase>(new GetWalletPageUseCase(this));
                services.AddSingleton<IUpdateWalletUseCase>(new UpdateWalletUseCase(this));
                services.AddSingleton<IPatchWalletUseCase>(new PatchWalletUseCase(this, this));
                services.AddSingleton<IDeleteWalletUseCase>(new DeleteWalletUseCase(this));
            },
            endpoints => endpoints.MapWalletEndpoints());

    Task<Wallet> ICreateWalletGateway.ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
    {
        Stored.Add(entity);

        return Task.FromResult(entity);
    }

    Task<Wallet?> IGetWalletByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.Find(entity => entity.Id == id));
    }

    Task<PageResult<Wallet>> IGetWalletPageGateway.ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
    {
        ReceivedPages.Add(page);
        ReceivedFilters.Add(filter);

        return Task.FromResult(new PageResult<Wallet>([.. Stored], page.Page, page.Size, Stored.Count));
    }

    Task<Wallet?> IUpdateWalletGateway.ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
    {
        var index = Stored.FindIndex(stored => stored.Id == entity.Id);

        if (index < 0)
        {
            return Task.FromResult<Wallet?>(null);
        }

        Stored[index] = entity;

        return Task.FromResult<Wallet?>(entity);
    }

    Task<bool> IDeleteWalletGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
    {
        return Task.FromResult(Stored.RemoveAll(stored => stored.Id == id) > 0);
    }
}
