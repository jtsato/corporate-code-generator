using System.Text.Json;
using Io.Example.Diamond.Bootstrap;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Bootstrap.Commons;

public sealed class OpenApiDocumentTests
{
    [Fact]
    public async Task DescribesEveryOperation()
    {
        await using var developmentFactory = new EfCoreWebApplicationFactory()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var developmentClient = developmentFactory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await developmentClient.GetAsync("/openapi/v1.json", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        var paths = document.RootElement.GetProperty("paths");
        Assert.Equal(["/regions", "/regions/deleted", "/regions/deleted/{id}", "/regions/{id}/restore", "/regions/{id}", "/customers", "/customers/deleted", "/customers/deleted/{id}", "/customers/{id}/restore", "/customers/{id}", "/regions/{id}/customers", "/orders", "/orders/deleted", "/orders/deleted/{id}", "/orders/{id}/restore", "/orders/{id}", "/customers/{id}/relationships/billing-customer/orders", "/customers/{id}/relationships/shipping-customer/orders", "/regions/{id}/orders"], paths.EnumerateObject().Select(path => path.Name));
        Assert.Equal("CreateRegion", paths.GetProperty("/regions").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Equal("GetRegionById", paths.GetProperty("/regions/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetRegionPage", paths.GetProperty("/regions").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedRegionPage", paths.GetProperty("/regions/deleted").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetDeletedRegionById", paths.GetProperty("/regions/deleted/{id}").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("UpdateRegion", paths.GetProperty("/regions/{id}").GetProperty("put").GetProperty("operationId").GetString());
        Assert.Equal("PatchRegion", paths.GetProperty("/regions/{id}").GetProperty("patch").GetProperty("operationId").GetString());
        Assert.Equal("DeleteRegion", paths.GetProperty("/regions/{id}").GetProperty("delete").GetProperty("operationId").GetString());
        Assert.Equal("RestoreRegion", paths.GetProperty("/regions/{id}/restore").GetProperty("post").GetProperty("operationId").GetString());
        Assert.Contains("409", paths.GetProperty("/regions").GetProperty("post").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/regions/{id}").GetProperty("put").GetProperty("responses").EnumerateObject().Select(response => response.Name));
        Assert.Contains("409", paths.GetProperty("/regions/{id}").GetProperty("patch").GetProperty("responses").EnumerateObject().Select(response => response.Name));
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
        Assert.Equal("GetCustomerPageByRegion", paths.GetProperty("/regions/{id}/customers").GetProperty("get").GetProperty("operationId").GetString());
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
        Assert.Equal("GetOrderPageByBillingCustomer", paths.GetProperty("/customers/{id}/relationships/billing-customer/orders").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetOrderPageByShippingCustomer", paths.GetProperty("/customers/{id}/relationships/shipping-customer/orders").GetProperty("get").GetProperty("operationId").GetString());
        Assert.Equal("GetOrderPageByRegion", paths.GetProperty("/regions/{id}/orders").GetProperty("get").GetProperty("operationId").GetString());

        await using var productionFactory = new EfCoreWebApplicationFactory()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        using var productionClient = productionFactory.CreateClient();
        using var productionResponse = await productionClient.GetAsync("/openapi/v1.json", cancellationToken);

        Assert.Equal(404, (int)productionResponse.StatusCode);
    }
}
