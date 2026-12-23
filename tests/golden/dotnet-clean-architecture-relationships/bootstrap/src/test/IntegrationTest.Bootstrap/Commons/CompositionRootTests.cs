using Io.Github.Jtsato.Customerorderservice.Bootstrap;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Bootstrap.Commons;

public sealed class CompositionRootTests
{
    [Fact]
    public async Task RegistersTheCustomerServicesAsSingletons()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertSingleton<ICreateCustomerUseCase, CreateCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetCustomerByIdUseCase, GetCustomerByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<ICreateCustomerGateway, CreateCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetCustomerByIdGateway, GetCustomerByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetCustomerPageUseCase, GetCustomerPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetCustomerPageGateway, GetCustomerPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IUpdateCustomerUseCase, UpdateCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IPatchCustomerUseCase, PatchCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IDeleteCustomerUseCase, DeleteCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IRestoreCustomerUseCase, RestoreCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedCustomerByIdUseCase, GetDeletedCustomerByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedCustomerPageUseCase, GetDeletedCustomerPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IUpdateCustomerGateway, UpdateCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IDeleteCustomerGateway, DeleteCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IRestoreCustomerGateway, RestoreCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedCustomerByIdGateway, GetDeletedCustomerByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedCustomerPageGateway, GetDeletedCustomerPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<CustomerRepository, CustomerRepository>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<PersistenceTransaction, PersistenceTransaction>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesCustomerThenReadsItBack()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var read = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/customers/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", await read.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PagesCustomersAfterCreatingOne()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var page = await client.GetAsync("/customers", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await page.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task SortsCustomersAfterCreatingOne()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var sorted = await client.GetAsync("/customers?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/customers?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await sorted.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesCustomerThenDeletesIt()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","email":"sample-2"}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","email":"sample-2"}""", await replaced.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","email":"sample-2"}""", await read.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RetainsCustomerAsATombstoneAndRestoresIt()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var deleted = await client.DeleteAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var active = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var tombstone = await client.GetAsync("/customers/deleted/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deletedPage = await client.GetAsync("/customers/deleted", cancellationToken);
        using var restored = await client.PostAsync("/customers/00000000-0000-4000-8000-000000000001/restore", null, cancellationToken);
        using var read = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)active.StatusCode);
        Assert.Equal(200, (int)tombstone.StatusCode);
        Assert.Contains("\"deletedAt\"", await tombstone.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)deletedPage.StatusCode);
        Assert.Equal(204, (int)restored.StatusCode);
        Assert.Equal(200, (int)read.StatusCode);
    }

    [Fact]
    public async Task RejectsCustomerThatRepeatsAnIdentifier()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new global::System.Net.Http.HttpRequestMessage(global::System.Net.Http.HttpMethod.Post, "/customers")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", null, "application/json"),
        };
        localizedRequest.Headers.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var localized = await client.SendAsync(localizedRequest, cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(409, (int)duplicate.StatusCode);
        Assert.Equal("""{"code":409,"message":"Customer already exists.","fields":[{"name":"id","message":"Value is already in use."}]}""", await duplicate.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(409, (int)localized.StatusCode);
        Assert.Equal("""{"code":409,"message":"Recurso Customer já existe.","fields":[{"name":"id","message":"O valor já está em uso."}]}""", await localized.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task RegistersTheOrderServicesAsSingletons()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertSingleton<ICreateOrderUseCase, CreateOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetOrderByIdUseCase, GetOrderByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<ICreateOrderGateway, CreateOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetOrderByIdGateway, GetOrderByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetOrderPageUseCase, GetOrderPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetOrderPageGateway, GetOrderPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IUpdateOrderUseCase, UpdateOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IPatchOrderUseCase, PatchOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IDeleteOrderUseCase, DeleteOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IRestoreOrderUseCase, RestoreOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedOrderByIdUseCase, GetDeletedOrderByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedOrderPageUseCase, GetDeletedOrderPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IUpdateOrderGateway, UpdateOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IDeleteOrderGateway, DeleteOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IRestoreOrderGateway, RestoreOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedOrderByIdGateway, GetDeletedOrderByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetDeletedOrderPageGateway, GetDeletedOrderPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<OrderRepository, OrderRepository>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<PersistenceTransaction, PersistenceTransaction>(first.ServiceProvider, second.ServiceProvider);
        AssertSingleton<IGetOrderPageByCustomerUseCase, GetOrderPageByCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesOrderThenReadsItBack()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var read = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/orders/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", await read.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PagesOrdersAfterCreatingOne()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var page = await client.GetAsync("/orders", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await page.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task SortsOrdersAfterCreatingOne()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var sorted = await client.GetAsync("/orders?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/orders?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await sorted.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesOrderThenDeletesIt()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var created = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", await replaced.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"status":"sample-2","customerId":"00000000-0000-4000-8000-000000000002"}""", await read.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RetainsOrderAsATombstoneAndRestoresIt()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var deleted = await client.DeleteAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var active = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var tombstone = await client.GetAsync("/orders/deleted/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deletedPage = await client.GetAsync("/orders/deleted", cancellationToken);
        using var restored = await client.PostAsync("/orders/00000000-0000-4000-8000-000000000001/restore", null, cancellationToken);
        using var read = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)active.StatusCode);
        Assert.Equal(200, (int)tombstone.StatusCode);
        Assert.Contains("\"deletedAt\"", await tombstone.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)deletedPage.StatusCode);
        Assert.Equal(204, (int)restored.StatusCode);
        Assert.Equal(200, (int)read.StatusCode);
    }

    [Fact]
    public async Task RejectsOrderThatRepeatsAnIdentifier()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","email":"sample"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","email":"sample-2"}""", cancellationToken);
        using var created = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new global::System.Net.Http.HttpRequestMessage(global::System.Net.Http.HttpMethod.Post, "/orders")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"status":"sample","customerId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"),
        };
        localizedRequest.Headers.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var localized = await client.SendAsync(localizedRequest, cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(409, (int)duplicate.StatusCode);
        Assert.Equal("""{"code":409,"message":"Order already exists.","fields":[{"name":"id","message":"Value is already in use."}]}""", await duplicate.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(409, (int)localized.StatusCode);
        Assert.Equal("""{"code":409,"message":"Recurso Order já existe.","fields":[{"name":"id","message":"O valor já está em uso."}]}""", await localized.Content.ReadAsStringAsync(cancellationToken));
    }

    private static async Task StoreAsync(HttpClient client, string route, string body, CancellationToken cancellationToken)
    {
        using var content = new StringContent(body, null, "application/json");
        using var response = await client.PostAsync(route, content, cancellationToken);

        Assert.Equal(201, (int)response.StatusCode);
    }

    private static void AssertSingleton<TService, TImplementation>(IServiceProvider first, IServiceProvider second)
        where TService : class
    {
        var service = first.GetRequiredService<TService>();

        Assert.IsType<TImplementation>(service);
        Assert.Same(service, second.GetRequiredService<TService>());
    }
}
