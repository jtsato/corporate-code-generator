using Io.Example.Diamond.Core.Domains.Regions.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Regions.EntryPoints;

public sealed class GetRegionByIdEndpointTests
{
    [Fact]
    public async Task ReturnsTheEntity()
    {
        var gateway = new FakeRegionGateway();
        gateway.Stored.Add(new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        });
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        await using var host = await new FakeRegionGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Region was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundInTheRequestedLocale()
    {
        await using var host = await new FakeRegionGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Recurso Region não encontrado.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        await using var host = await new FakeRegionGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/regions/rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

}
