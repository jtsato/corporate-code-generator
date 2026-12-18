using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Domains.Wallets.EntryPoints;

public sealed class GetWalletPageEndpointTests
{
    [Fact]
    public async Task ReturnsThePageEnvelope()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
using (var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken)))
        {
            var item = Assert.Single(body.RootElement.GetProperty("items").EnumerateArray());
            Assert.True(item.GetProperty("createdAt").GetDateTimeOffset() != default);
            Assert.True(item.GetProperty("updatedAt").GetDateTimeOffset() != default);
        }
    }

    [Fact]
    public async Task PassesTheDefaultPagingAndNoFilterToTheGateway()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var received = Assert.Single(gateway.ReceivedPages);
        Assert.Equal(PageRequest.DefaultPage, received.Page);
        Assert.Equal(PageRequest.DefaultSize, received.Size);
        Assert.Empty(received.Sort);
        Assert.Empty(Assert.Single(gateway.ReceivedFilters).Conditions);
    }

    [Fact]
    public async Task PassesTheRequestedPageAndSizeToTheGateway()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?page=2&size=5", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var received = Assert.Single(gateway.ReceivedPages);
        Assert.Equal(2, received.Page);
        Assert.Equal(5, received.Size);
    }

    [Fact]
    public async Task FiltersById()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
    public async Task SortsByIdAscending()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=id:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new SortOrder("id", SortDirection.Ascending)], Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task SortsByBalanceAscending()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=balance:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new SortOrder("balance", SortDirection.Ascending)], Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task PassesRepeatedSortsToTheGatewayInRequestOrder()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=id:desc&sort=id:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal(
            [new SortOrder("id", SortDirection.Descending), new SortOrder("id", SortDirection.Ascending)],
            Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task RejectsAMalformedSortWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[0]","message":"Sort format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASortOnAnUnsupportedField()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=id:asc&sort=rejected-field:asc", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[1]","message":"Unsupported sort field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnUnsupportedSortDirectionWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=id:rejected-direction", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[0]","message":"Unsupported sort direction."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task ReportsPageFilterAndSortFailuresTogetherInThatOrder()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/wallets?sort=rejected-value&filter=rejected-value&page=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"page","message":"Invalid value."},{"name":"filter[0]","message":"Filter format is invalid."},{"name":"sort[0]","message":"Sort format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASortOnAnUnsupportedFieldInTheRequestedLocale()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/wallets?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        var field = Assert.Single(body.RootElement.GetProperty("fields").EnumerateArray());
        Assert.Equal("sort[0]", field.GetProperty("name").GetString());
        Assert.Equal("Campo de ordenação não suportado.", field.GetProperty("message").GetString());
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnInvalidPageWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
        await using var host = await gateway.StartAsync();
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
            Balance = 1.5m,            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
}
