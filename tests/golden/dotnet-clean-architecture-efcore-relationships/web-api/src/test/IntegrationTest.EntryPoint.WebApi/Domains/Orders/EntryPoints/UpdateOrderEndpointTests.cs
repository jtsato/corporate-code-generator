using Io.Example.Diamond.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class UpdateOrderEndpointTests
{
    [Fact]
    public async Task ReplacesTheEntityAndReturnsIt()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task TakesTheIdentifierFromThePathAndNotFromTheBody()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000002","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Order was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"total","message":"Total is required."},{"name":"billingCustomerId","message":"billingCustomerId is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":"rejected-value","billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"total","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/rejected-value", content, cancellationToken);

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

    private static Order Updated()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }
}
