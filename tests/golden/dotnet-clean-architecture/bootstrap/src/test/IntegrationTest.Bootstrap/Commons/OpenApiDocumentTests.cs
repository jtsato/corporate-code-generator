using System.Text.Json;
using Io.Github.Jtsato.Walletservice.Bootstrap;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap.Commons;

public sealed class OpenApiDocumentTests
{
    [Fact]
    public async Task DescribesEveryOperation()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await client.GetAsync("/openapi/v1.json", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        var paths = document.RootElement.GetProperty("paths");
        Assert.Equal(["/wallets", "/wallets/{id}"], paths.EnumerateObject().Select(path => path.Name));
        Assert.Equal("CreateWallet", paths.GetProperty("/wallets").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Equal("GetWalletById", paths.GetProperty("/wallets/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetWalletPage", paths.GetProperty("/wallets").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("UpdateWallet", paths.GetProperty("/wallets/{id}").GetProperty("put").GetProperty("operationId").GetString());
        Assert.Equal("PatchWallet", paths.GetProperty("/wallets/{id}").GetProperty("patch").GetProperty("operationId").GetString());
        Assert.Equal("DeleteWallet", paths.GetProperty("/wallets/{id}").GetProperty("delete").GetProperty("operationId").GetString());
        Assert.Contains("409", paths.GetProperty("/wallets").GetProperty("post").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/wallets/{id}").GetProperty("put").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/wallets/{id}").GetProperty("patch").GetProperty("responses").EnumerateObject().Select(response => response.Name));
    }
}
