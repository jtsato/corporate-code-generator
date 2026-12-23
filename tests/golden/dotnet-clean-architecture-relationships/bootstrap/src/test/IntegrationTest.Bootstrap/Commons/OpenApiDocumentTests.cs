using System.Text.Json;
using Io.Github.Jtsato.Customerorderservice.Bootstrap;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Bootstrap.Commons;

public sealed class OpenApiDocumentTests
{
    [Fact]
    public async Task DescribesEveryOperation()
    {
        await using var developmentFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var developmentClient = developmentFactory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await developmentClient.GetAsync("/openapi/v1.json", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        var paths = document.RootElement.GetProperty("paths");
        Assert.Equal(["/customers", "/customers/deleted", "/customers/deleted/{id}", "/customers/{id}/restore", "/customers/{id}", "/orders", "/orders/deleted", "/orders/deleted/{id}", "/orders/{id}/restore", "/orders/{id}", "/customers/{id}/orders"], paths.EnumerateObject().Select(path => path.Name));
        Assert.Equal("CreateCustomer", paths.GetProperty("/customers").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Equal("GetCustomerById", paths.GetProperty("/customers/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetCustomerPage", paths.GetProperty("/customers").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedCustomerPage", paths.GetProperty("/customers/deleted").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedCustomerById", paths.GetProperty("/customers/deleted/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("UpdateCustomer", paths.GetProperty("/customers/{id}").GetProperty("put").GetProperty("operationId").GetString());
        Assert.Equal("PatchCustomer", paths.GetProperty("/customers/{id}").GetProperty("patch").GetProperty("operationId").GetString());
        Assert.Equal("DeleteCustomer", paths.GetProperty("/customers/{id}").GetProperty("delete").GetProperty("operationId").GetString());
        Assert.Equal("RestoreCustomer", paths.GetProperty("/customers/{id}/restore").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Contains("409", paths.GetProperty("/customers").GetProperty("post").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/customers/{id}").GetProperty("put").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/customers/{id}").GetProperty("patch").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Equal("CreateOrder", paths.GetProperty("/orders").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Equal("GetOrderById", paths.GetProperty("/orders/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetOrderPage", paths.GetProperty("/orders").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedOrderPage", paths.GetProperty("/orders/deleted").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedOrderById", paths.GetProperty("/orders/deleted/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("UpdateOrder", paths.GetProperty("/orders/{id}").GetProperty("put").GetProperty("operationId").GetString());
        Assert.Equal("PatchOrder", paths.GetProperty("/orders/{id}").GetProperty("patch").GetProperty("operationId").GetString());
        Assert.Equal("DeleteOrder", paths.GetProperty("/orders/{id}").GetProperty("delete").GetProperty("operationId").GetString());
        Assert.Equal("RestoreOrder", paths.GetProperty("/orders/{id}/restore").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Contains("409", paths.GetProperty("/orders").GetProperty("post").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/orders/{id}").GetProperty("put").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/orders/{id}").GetProperty("patch").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Equal("GetOrderPageByCustomer", paths.GetProperty("/customers/{id}/orders").GetProperty("get").GetProperty("operationId").GetString());

        await using var productionFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        using var productionClient = productionFactory.CreateClient();
        using var productionResponse = await productionClient.GetAsync("/openapi/v1.json", cancellationToken);

        Assert.Equal(404, (int)productionResponse.StatusCode);
    }
}
