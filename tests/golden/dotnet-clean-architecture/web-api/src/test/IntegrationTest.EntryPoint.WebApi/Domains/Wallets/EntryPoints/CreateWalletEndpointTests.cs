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

public sealed class CreateWalletEndpointTests
{
    [Fact]
    public async Task CreatesTheEntityAndReturnsItsLocation()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");
        var expected = new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };

        using var response = await host.Client.PostAsync("/wallets", content, cancellationToken);

        Assert.Equal(201, (int)response.StatusCode);
        Assert.Equal("/wallets/00000000-0000-4000-8000-000000000001", response.Headers.Location?.OriginalString);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([expected], gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/wallets", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Identifier is required."},{"name":"balance","message":"Balance is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesInTheRequestedLocale()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/wallets", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Requisição inválida.", body.RootElement.GetProperty("message").GetString());
        Assert.Equal(
            ["id|Identificador é obrigatório.", "balance|O campo Balance é obrigatório."],
            body.RootElement.GetProperty("fields").EnumerateArray().Select(field => $"{field.GetProperty("name").GetString()}|{field.GetProperty("message").GetString()}").ToArray());
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"rejected-value","balance":1.5}""", null, "application/json");

        using var response = await host.Client.PostAsync("/wallets", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMalformedJson()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{", null, "application/json");

        using var response = await host.Client.PostAsync("/wallets", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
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
