using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints;
using Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Domains.Wallets.EntryPoints;

public sealed class GetWalletByIdEndpointTests
{
    [Fact]
    public async Task ReturnsTheEntity()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        });
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        await using var host = await StartAsync(new FakeWalletGateway());
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Wallet was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundInTheRequestedLocale()
    {
        await using var host = await StartAsync(new FakeWalletGateway());
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Recurso Wallet não encontrado.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        await using var host = await StartAsync(new FakeWalletGateway());
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets/rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    private static Task<WebApiTestHost> StartAsync(FakeWalletGateway gateway) =>
        WebApiTestHost.StartAsync(
            services =>
            {
                services.AddSingleton<ICreateWalletUseCase>(new CreateWalletUseCase(gateway));
                services.AddSingleton<IGetWalletByIdUseCase>(new GetWalletByIdUseCase(gateway));
                services.AddSingleton<IGetWalletPageUseCase>(new GetWalletPageUseCase(gateway));
            },
            endpoints => endpoints.MapWalletEndpoints());

    private sealed class FakeWalletGateway : ICreateWalletGateway, IGetWalletByIdGateway, IGetWalletPageGateway
    {
        public List<Wallet> Stored { get; } = [];

        public Task<Wallet> ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
        {
            Stored.Add(entity);

            return Task.FromResult(entity);
        }

        public Task<Wallet?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(Stored.Find(entity => entity.Id == id));
        }

        public Task<PageResult<Wallet>> ExecuteAsync(PageRequest page, FilterExpression filter, CancellationToken cancellationToken)
        {
            return Task.FromResult(new PageResult<Wallet>([.. Stored], page.Page, page.Size, Stored.Count));
        }
    }
}
