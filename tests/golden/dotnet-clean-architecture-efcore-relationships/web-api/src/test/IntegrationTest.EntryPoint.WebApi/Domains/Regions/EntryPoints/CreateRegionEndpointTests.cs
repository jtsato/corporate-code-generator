using Io.Example.Diamond.Core.Domains.Regions.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Regions.EntryPoints;

public sealed class CreateRegionEndpointTests
{
    [Fact]
    public async Task CreatesTheEntityAndReturnsItsLocation()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json");
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };

        using var response = await host.Client.PostAsync("/regions", content, cancellationToken);

        Assert.Equal(201, (int)response.StatusCode);
        Assert.Equal("/regions/00000000-0000-4000-8000-000000000001", response.Headers.Location?.OriginalString);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([expected], gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/regions", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Identifier is required."},{"name":"name","message":"Name is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesInTheRequestedLocale()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/regions", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Requisição inválida.", body.RootElement.GetProperty("message").GetString());
        Assert.Equal(
            ["id|Identificador é obrigatório.", "name|O campo Name é obrigatório."],
            body.RootElement.GetProperty("fields").EnumerateArray().Select(field => $"{field.GetProperty("name").GetString()}|{field.GetProperty("message").GetString()}").ToArray());
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"rejected-value","name":"sample"}""", null, "application/json");

        using var response = await host.Client.PostAsync("/regions", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMalformedJson()
    {
        var gateway = new FakeRegionGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{", null, "application/json");

        using var response = await host.Client.PostAsync("/regions", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }
}
