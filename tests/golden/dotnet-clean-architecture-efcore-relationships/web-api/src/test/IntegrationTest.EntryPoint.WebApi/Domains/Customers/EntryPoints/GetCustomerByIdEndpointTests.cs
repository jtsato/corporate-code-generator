using Io.Example.Diamond.Core.Domains.Customers.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Customers.EntryPoints;

public sealed class GetCustomerByIdEndpointTests
{
    [Fact]
    public async Task ReturnsTheEntity()
    {
        var gateway = new FakeCustomerGateway();
        gateway.Stored.Add(new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        });
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
using (var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken)))
        {
            Assert.True(body.RootElement.GetProperty("createdAt").GetDateTimeOffset() != default);
            Assert.True(body.RootElement.GetProperty("updatedAt").GetDateTimeOffset() != default);
        }
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        await using var host = await new FakeCustomerGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Customer was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundInTheRequestedLocale()
    {
        await using var host = await new FakeCustomerGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Recurso Customer não encontrado.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        await using var host = await new FakeCustomerGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

}
