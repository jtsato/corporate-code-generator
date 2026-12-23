using Io.Example.Diamond.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class GetOrderByIdEndpointTests
{
    [Fact]
    public async Task ReturnsTheEntity()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        });
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        await using var host = await new FakeOrderGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Order was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReturnsNotFoundInTheRequestedLocale()
    {
        await using var host = await new FakeOrderGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Recurso Order não encontrado.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        await using var host = await new FakeOrderGateway().StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/orders/rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

}
