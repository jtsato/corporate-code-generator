using Io.Example.Diamond.Bootstrap;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Bootstrap.Commons;

/// <summary>The rules between Order and its Customer over HTTP, through the composed application.</summary>
public sealed class GetOrderPageByShippingCustomerHttpRuleTests
{
    [Fact]
    public async Task RejectsEveryWriteWhoseParentIsUnknownOrDeleted()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        await StoreParentsAsync(client);

        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Put, "/orders/00000000-0000-4000-8000-000000000001", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Put, "/orders/00000000-0000-4000-8000-000000000001", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingChild);
        await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"shippingCustomerId":"00000000-0000-4000-8000-000000000003"}""", 404, MissingChild);
        await SendAsync(client, HttpMethod.Post, "/orders/00000000-0000-4000-8000-000000000001/restore", null, 404, MissingChild);
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 404, MissingParent);

        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/orders/00000000-0000-4000-8000-000000000001/restore", null, 409);
        await SendAsync(client, HttpMethod.Put, "/orders/00000000-0000-4000-8000-000000000001", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"shippingCustomerId":"00000000-0000-4000-8000-000000000003"}""", 404, MissingParent);

        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000003","name":"sample-3","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 204);
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 404, MissingParent);
        // The identifier is taken too: the parent is reported first.
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Put, "/orders/00000000-0000-4000-8000-000000000001", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"shippingCustomerId":"00000000-0000-4000-8000-000000000003"}""", 404, MissingParent);
        await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"shippingCustomerId":"00000000-0000-4000-8000-000000000003"}""", 404, """{"code":404,"message":"Recurso Customer não encontrado.","fields":[]}""", "pt-BR");
    }

    [Fact]
    public async Task KeepsAParentWithAnActiveChildAndAChildWithoutAnActiveParent()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        await StoreParentsAsync(client);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000003","name":"sample-3","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000003","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);

        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 409, """{"code":409,"message":"Customer has active orders.","fields":[]}""");
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 409, """{"code":409,"message":"Customer: existem registros ativos de Order.","fields":[]}""", "pt-BR");
        await SendAsync(client, HttpMethod.Delete, "/orders/00000000-0000-4000-8000-000000000001", null, 204);
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000003", null, 204);

        await SendAsync(client, HttpMethod.Post, "/orders/00000000-0000-4000-8000-000000000001/restore", null, 409, """{"code":409,"message":"Order cannot be restored because its shipping customer is deleted.","fields":[]}""");
        await SendAsync(client, HttpMethod.Post, "/orders/00000000-0000-4000-8000-000000000001/restore", null, 409, """{"code":409,"message":"Order: não é possível restaurar porque o registro de Customer foi excluído.","fields":[]}""", "pt-BR");
        await SendAsync(client, HttpMethod.Post, "/customers/00000000-0000-4000-8000-000000000003/restore", null, 204);
        await SendAsync(client, HttpMethod.Post, "/orders/00000000-0000-4000-8000-000000000001/restore", null, 204);
    }

    private const string MissingChild = """{"code":404,"message":"Order was not found.","fields":[]}""";

    private const string MissingParent = """{"code":404,"message":"Customer was not found.","fields":[]}""";

    private static async Task StoreParentsAsync(HttpClient client)
    {
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", 201);
    }

    private static async Task SendAsync(HttpClient client, HttpMethod method, string path, string? body, int status, string? expected = null, string locale = "en")
    {
        using var request = new HttpRequestMessage(method, path)
        {
            Content = body is null ? null : new StringContent(body, null, "application/json"),
        };
        request.Headers.TryAddWithoutValidation("Accept-Language", locale);
        using var response = await client.SendAsync(request, TestContext.Current.CancellationToken);
        var text = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);

        Assert.Equal(status, (int)response.StatusCode);
        Assert.Equal(expected ?? text, text);
    }
}
