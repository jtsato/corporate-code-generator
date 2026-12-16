using Io.Github.Jtsato.Walletservice.Bootstrap;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap.Commons;

public sealed class CompositionRootTests
{
    [Fact]
    public async Task RegistersTheWalletServicesAsSingletons()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertSingleton<ICreateWalletUseCase, CreateWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetWalletByIdUseCase, GetWalletByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<ICreateWalletGateway, CreateWalletProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetWalletByIdGateway, GetWalletByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetWalletPageUseCase, GetWalletPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetWalletPageGateway, GetWalletPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<WalletRepository, WalletRepository>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesWalletThenReadsItBack()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");

        using var created = await client.PostAsync("/wallets", content, cancellationToken);
        using var read = await client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/wallets/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", await read.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PagesWalletsAfterCreatingOne()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");

        using var created = await client.PostAsync("/wallets", content, cancellationToken);
        using var page = await client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await page.Content.ReadAsStringAsync(cancellationToken));
    }

    private static void AssertSingleton<TService, TImplementation>(IServiceProvider first, IServiceProvider second)
        where TService : class
    {
        var service = first.GetRequiredService<TService>();

        Assert.IsType<TImplementation>(service);
        Assert.Same(service, second.GetRequiredService<TService>());
    }
}
