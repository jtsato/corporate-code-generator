using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Regions.EntryPoints;

public sealed class GetRegionPageEndpointTests
{
    [Fact]
    public async Task ReturnsThePageEnvelope()
    {
        var gateway = new FakeRegionGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PassesTheDefaultPagingAndNoFilterToTheGateway()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions", cancellationToken);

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
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?page=2&size=5", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var received = Assert.Single(gateway.ReceivedPages);
        Assert.Equal(2, received.Page);
        Assert.Equal(5, received.Size);
    }

    [Fact]
    public async Task FiltersById()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=id:eq:00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var condition = Assert.Single(Assert.Single(gateway.ReceivedFilters).Conditions);
        Assert.Equal("id", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], condition.Values);
    }

    [Fact]
    public async Task FiltersByName()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=name:eq:sample", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var condition = Assert.Single(Assert.Single(gateway.ReceivedFilters).Conditions);
        Assert.Equal("name", condition.Field);
        Assert.Equal(FilterOperator.Equal, condition.Operator);
        Assert.Equal(["sample"], condition.Values);
    }

    [Fact]
    public async Task CombinesRepeatedFiltersAndSplitsAnInFilterAtItsCommas()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=id:eq:00000000-0000-4000-8000-000000000001&filter=id:in:00000000-0000-4000-8000-000000000001,00000000-0000-4000-8000-000000000002", cancellationToken);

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
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=id:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new SortOrder("id", SortDirection.Ascending)], Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task SortsByNameAscending()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=name:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal([new SortOrder("name", SortDirection.Ascending)], Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task PassesRepeatedSortsToTheGatewayInRequestOrder()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=id:desc&sort=id:asc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal(
            [new SortOrder("id", SortDirection.Descending), new SortOrder("id", SortDirection.Ascending)],
            Assert.Single(gateway.ReceivedPages).Sort);
    }

    [Fact]
    public async Task RejectsAMalformedSortWithoutEchoingIt()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[0]","message":"Sort format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASortOnAnUnsupportedField()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=id:asc&sort=rejected-field:asc", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[1]","message":"Unsupported sort field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnUnsupportedSortDirectionWithoutEchoingIt()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=id:rejected-direction", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"sort[0]","message":"Unsupported sort direction."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task ReportsPageFilterAndSortFailuresTogetherInThatOrder()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?sort=rejected-value&filter=rejected-value&page=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"page","message":"Invalid value."},{"name":"filter[0]","message":"Filter format is invalid."},{"name":"sort[0]","message":"Sort format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASortOnAnUnsupportedFieldInTheRequestedLocale()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/regions?sort=rejected-field:asc", cancellationToken);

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
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?page=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"page","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASizeAboveTheMaximum()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync($"/regions?size={PageRequest.MaxSize + 1}", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"size","message":"Page size must be less than or equal to 100."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsASizeAboveTheMaximumInTheRequestedLocale()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync($"/regions?size={PageRequest.MaxSize + 1}", cancellationToken);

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
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter format is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAFilterOnAnUnsupportedField()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=rejected-field:eq:1", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Unsupported filter field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAnOperatorTheFieldDoesNotAllow()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=id:gt:00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter operator is not allowed for this field."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions?filter=id:eq:rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"filter[0]","message":"Filter value is invalid."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.ReceivedPages);
    }

    private static Region Sample()
    {
        return new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
    }
}
