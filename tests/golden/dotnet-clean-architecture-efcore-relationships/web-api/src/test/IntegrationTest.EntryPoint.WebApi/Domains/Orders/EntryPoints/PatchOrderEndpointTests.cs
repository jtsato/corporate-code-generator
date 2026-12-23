using Io.Example.Diamond.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class PatchOrderEndpointTests
{
    [Fact]
    public async Task AppliesTheSuppliedValueAndKeepsTheRest()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"total":2.5}""", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Single(gateway.Stored);
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"total":2.5}""", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Order was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task ClearsAnOptionalValueSuppliedAsNull()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"shippingCustomerId":null}""", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":null,"regionId":"00000000-0000-4000-8000-000000000001"}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task RejectsARequiredValueSuppliedAsNull()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"total":null}""", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"total","message":"Total is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAnEmptyPatch()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"command","message":"At least one field must be provided."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PatchAsync("/orders/rejected-value", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    private static Order Sample()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }
}
