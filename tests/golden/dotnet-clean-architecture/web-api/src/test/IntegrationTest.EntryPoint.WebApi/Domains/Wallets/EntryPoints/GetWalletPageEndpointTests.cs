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

public sealed class GetWalletPageEndpointTests
{
    [Fact]
    public async Task ReturnsThePageEnvelope()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PassesTheDefaultPagingAndNoFilterToTheGateway()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new PageRequest(PageRequest.DefaultPage, PageRequest.DefaultSize)], gateway.ReceivedPages);
        Assert.Empty(Assert.Single(gateway.ReceivedFilters).Conditions);
    }

    [Fact]
    public async Task PassesTheRequestedPageAndSizeToTheGateway()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?page=2&size=5", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new PageRequest(2, 5)], gateway.ReceivedPages);
    }

    [Fact]
    public async Task FiltersById()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=id:eq:00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var condition = Assert.Single(Assert.Single(gateway.ReceivedFilters).Conditions);
        Assert.Equal("id", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], condition.Values);
    }

    [Fact]
    public async Task FiltersByBalance()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=balance:eq:1.5", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var condition = Assert.Single(Assert.Single(gateway.ReceivedFilters).Conditions);
        Assert.Equal("balance", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal([1.5m], condition.Values);
    }

    [Fact]
    public async Task CombinesRepeatedFiltersAndSplitsAnInFilterAtItsCommas()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=id:eq:00000000-0000-4000-8000-000000000001&filter=id:in:00000000-0000-4000-8000-000000000001,00000000-0000-4000-8000-000000000002", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var conditions = Assert.Single(gateway.ReceivedFilters).Conditions;
        Assert.Equal(2, conditions.Count);
        Assert.Equal(FilterOperator.Equal, conditions[0].Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], conditions[0].Values);
        Assert.Equal(FilterOperator.In, conditions[1].Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001"), new Guid("00000000-0000-4000-8000-000000000002")], conditions[1].Values);
    }

    [Fact]
    public async Task RejectsAnInvalidPageWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?page=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"page","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASizeAboveTheMaximum()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync($"/wallets?size={PageRequest.MaxSize + 1}", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"size","message":"Page size must be less than or equal to 100."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASizeAboveTheMaximumInTheRequestedLocale()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync($"/wallets?size={PageRequest.MaxSize + 1}", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Requisição inválida.", body.RootElement.GetProperty("message").GetString());
        var field = Assert.Single(body.RootElement.GetProperty("fields").EnumerateArray());
        Assert.Equal("size", field.GetProperty("name").GetString());
        Assert.Equal("O tamanho da página deve ser menor ou igual a 100.", field.GetProperty("message").GetString());
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAMalformedFilterWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAFilterOnAnUnsupportedField()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=rejected-field:eq:1", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Unsupported filter field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnOperatorTheFieldDoesNotAllow()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=id:gt:00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter operator is not allowed for this field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await StartAsync(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?filter=id:eq:rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter value is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    private static Wallet Sample()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,
        };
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

        public List<PageRequest> ReceivedPages { get; } = [];

        public List<FilterExpression> ReceivedFilters { get; } = [];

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
            ReceivedPages.Add(page);
            ReceivedFilters.Add(filter);

            return Task.FromResult(new PageResult<Wallet>([.. Stored], page.Page, page.Size, Stored.Count));
        }
    }
}
