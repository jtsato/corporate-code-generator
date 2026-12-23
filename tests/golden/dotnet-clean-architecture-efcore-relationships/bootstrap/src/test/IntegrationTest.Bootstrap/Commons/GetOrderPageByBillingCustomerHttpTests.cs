using System.Text.Json;
using Io.Example.Diamond.Bootstrap;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Bootstrap.Commons;

/// <summary>The Order records of one Customer over HTTP, through the composed application.</summary>
public sealed class GetOrderPageByBillingCustomerHttpTests
{
    [Fact]
    public async Task ListsOnlyTheRecordsOfTheParentInThePath()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        await StoreParentsAsync(client);
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000002","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", 201);

        using var first = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 200);
        using var second = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000002/relationships/billing-customer/orders", null, 200);
        using var nextPage = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders?page=1&size=1", null, 200);
        using var filtered = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders?filter=id:eq:00000000-0000-4000-8000-000000000002", null, 200);

        Assert.Equal(["00000000-0000-4000-8000-000000000001"], IdentifiersOf(first));
        Assert.Equal(["00000000-0000-4000-8000-000000000002"], IdentifiersOf(second));
        Assert.Empty(IdentifiersOf(nextPage));
        Assert.Equal(1, nextPage.RootElement.GetProperty("totalItems").GetInt64());
        Assert.Empty(IdentifiersOf(filtered));
    }

    [Fact]
    public async Task AnswersNotFoundForAMissingParentAndForADeletedOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();

        using var missing = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 404);
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 200);
        await SendAsync(client, HttpMethod.Delete, "/customers/00000000-0000-4000-8000-000000000001", null, 204);
        using var deleted = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 404);

        Assert.Equal("Customer was not found.", missing.RootElement.GetProperty("message").GetString());
        Assert.Equal("Customer was not found.", deleted.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task RejectsAnInvalidPageBeforeReadingTheParent()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();

        await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders?page=-1", null, 400);
    }

    [Fact]
    public async Task MovesTheRecordWhenAPatchSendsAnotherParent()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        await StoreParentsAsync(client);
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);

        await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"billingCustomerId":"00000000-0000-4000-8000-000000000002"}""", 200);

        using var before = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 200);
        using var after = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000002/relationships/billing-customer/orders", null, 200);
        Assert.Empty(IdentifiersOf(before));
        Assert.Equal(["00000000-0000-4000-8000-000000000001"], IdentifiersOf(after));
    }

    [Fact]
    public async Task RejectsAPatchThatRemovesARequiredParent()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        await StoreParentsAsync(client);
        await SendAsync(client, HttpMethod.Post, "/orders", """{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);

        using var rejected = await SendAsync(client, HttpMethod.Patch, "/orders/00000000-0000-4000-8000-000000000001", """{"billingCustomerId":null}""", 400);

        using var page = await SendAsync(client, HttpMethod.Get, "/customers/00000000-0000-4000-8000-000000000001/relationships/billing-customer/orders", null, 200);
        var field = Assert.Single(rejected.RootElement.GetProperty("fields").EnumerateArray());
        Assert.Equal("billingCustomerId", field.GetProperty("name").GetString());
        Assert.Equal("billingCustomerId is required.", field.GetProperty("message").GetString());
        Assert.Equal(["00000000-0000-4000-8000-000000000001"], IdentifiersOf(page));
    }

    private static async Task StoreParentsAsync(HttpClient client)
    {
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", 201);
        await SendAsync(client, HttpMethod.Post, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", 201);
    }

    private static async Task<JsonDocument> SendAsync(HttpClient client, HttpMethod method, string path, string? body, int status)
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        using var request = new HttpRequestMessage(method, path)
        {
            Content = body is null ? null : new StringContent(body, null, "application/json"),
        };
        using var response = await client.SendAsync(request, cancellationToken);
        var text = await response.Content.ReadAsStringAsync(cancellationToken);

        Assert.Equal(status, (int)response.StatusCode);

        return JsonDocument.Parse(text.Length == 0 ? "null" : text);
    }

    private static string[] IdentifiersOf(JsonDocument page) =>
        [.. page.RootElement.GetProperty("items").EnumerateArray().Select(item => item.GetProperty("id").ToString())];
}
