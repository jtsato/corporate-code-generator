using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Domains.Wallets.EntryPoints;

public sealed class UpdateWalletEndpointTests
{
    [Fact]
    public async Task ReplacesTheEntityAndReturnsIt()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":2.5}""", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", content, cancellationToken);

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
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000002","balance":2.5}""", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", content, cancellationToken);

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
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":2.5}""", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(404, (int)response.StatusCode);
        Assert.Equal("""{"code":404,"message":"Wallet was not found.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"balance","message":"Balance is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        gateway.Stored.Add(Sample());
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":"rejected-value"}""", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"balance","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([Sample()], gateway.Stored);
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var gateway = new FakeWalletGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":2.5}""", null, "application/json");

        using var response = await host.Client.PutAsync("/wallets/rejected-value", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    private static Wallet Sample()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 1.5m,            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Wallet Updated()
    {
        return new Wallet
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Balance = 2.5m,            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
}
