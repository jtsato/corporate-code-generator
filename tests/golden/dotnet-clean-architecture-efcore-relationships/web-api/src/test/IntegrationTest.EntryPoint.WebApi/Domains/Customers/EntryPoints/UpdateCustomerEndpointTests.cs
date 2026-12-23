using Io.Example.Diamond.Core.Domains.Customers.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Customers.EntryPoints;

public sealed class UpdateCustomerEndpointTests
{
    [Fact]
    public async Task ReplacesTheEntityAndReturnsIt()
    {
        var gateway = new FakeCustomerGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
using (var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken)))
        {
            Assert.True(body.RootElement.GetProperty("createdAt").GetDateTimeOffset() != default);
            Assert.True(body.RootElement.GetProperty("updatedAt").GetDateTimeOffset() != default);
        }
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task TakesTheIdentifierFromThePathAndNotFromTheBody()
    {
        var gateway = new FakeCustomerGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
using (var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken)))
        {
            Assert.True(body.RootElement.GetProperty("createdAt").GetDateTimeOffset() != default);
            Assert.True(body.RootElement.GetProperty("updatedAt").GetDateTimeOffset() != default);
        }
        Assert.Equal([Updated()], gateway.Stored);
    }

    [Fact]
    public async Task ReturnsNotFoundForAnUnknownIdentifier()
    {
        var gateway = new FakeCustomerGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Customer was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeCustomerGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"name","message":"Name is required."},{"name":"regionId","message":"regionId is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeCustomerGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":["rejected-value"],"regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"name","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var gateway = new FakeCustomerGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/customers/rejected-value", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    private static Customer Sample()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Customer Updated()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
}
