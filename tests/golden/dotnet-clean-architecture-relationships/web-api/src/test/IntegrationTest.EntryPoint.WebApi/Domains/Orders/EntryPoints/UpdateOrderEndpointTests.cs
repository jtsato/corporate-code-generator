using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class UpdateOrderEndpointTests
{
    [Fact]
    public async Task ReplacesTheEntityAndReturnsIt()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task TakesTheIdentifierFromThePathAndNotFromTheBody()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000002","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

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
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"total","message":"Total is required."},{"name":"status","message":"Status is required."},{"name":"customerId","message":"customerId is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":"rejected-value","status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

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
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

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
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private static Order Updated()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
    }
}
