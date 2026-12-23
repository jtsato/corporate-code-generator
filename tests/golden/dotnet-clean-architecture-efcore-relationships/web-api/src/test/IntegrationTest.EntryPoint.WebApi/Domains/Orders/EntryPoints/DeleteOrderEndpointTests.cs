using Io.Example.Diamond.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class DeleteOrderEndpointTests
{
    [Fact]
    public async Task DeletesTheEntityAndAnswersWithoutABody()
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

        using var response = await host.Client.DeleteAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(204, (int)response.StatusCode);
        Assert.Equal(string.Empty, await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.DeleteAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Order was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.DeleteAsync("/orders/rejected-value", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }
}
