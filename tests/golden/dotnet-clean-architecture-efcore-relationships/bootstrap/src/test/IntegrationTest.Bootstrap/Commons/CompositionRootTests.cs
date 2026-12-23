using Io.Example.Diamond.Bootstrap;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Bootstrap.Commons;

public sealed class CompositionRootTests
{
    [Fact]
    public async Task RegistersTheRegionServicesWithScopedLifetimes()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertScoped<ICreateRegionUseCase, CreateRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetRegionByIdUseCase, GetRegionByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<ICreateRegionGateway, CreateRegionProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetRegionByIdGateway, GetRegionByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetRegionPageUseCase, GetRegionPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetRegionPageGateway, GetRegionPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateRegionUseCase, UpdateRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IPatchRegionUseCase, PatchRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteRegionUseCase, DeleteRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreRegionUseCase, RestoreRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedRegionByIdUseCase, GetDeletedRegionByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedRegionPageUseCase, GetDeletedRegionPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateRegionGateway, UpdateRegionProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteRegionGateway, DeleteRegionProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreRegionGateway, RestoreRegionProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedRegionByIdGateway, GetDeletedRegionByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedRegionPageGateway, GetDeletedRegionPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<RegionRepository, RegionRepository>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<PersistenceTransaction, PersistenceTransaction>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesRegionThenReadsItBack()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/regions", content, cancellationToken);
        using var read = await client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/regions/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", await read.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PagesRegionsAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/regions", content, cancellationToken);
        using var page = await client.GetAsync("/regions", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await page.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task SortsRegionsAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json");

        using var created = await client.PostAsync("/regions", content, cancellationToken);
        using var sorted = await client.GetAsync("/regions?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/regions?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await sorted.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesRegionThenDeletesIt()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/regions", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/regions/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2"}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/regions/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2"}""", await replaced.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2"}""", await read.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RejectsRegionThatRepeatsAnIdentifier()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/regions", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/regions", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new HttpRequestMessage(HttpMethod.Post, "/regions")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", null, "application/json"),
        };
        localizedRequest.Headers.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var localized = await client.SendAsync(localizedRequest, cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(409, (int)duplicate.StatusCode);
        Assert.Equal("""{"code":409,"message":"Region already exists.","fields":[{"name":"id","message":"Value is already in use."}]}""", await duplicate.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(409, (int)localized.StatusCode);
        Assert.Equal("""{"code":409,"message":"Recurso Region já existe.","fields":[{"name":"id","message":"O valor já está em uso."}]}""", await localized.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task RegistersTheCustomerServicesWithScopedLifetimes()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertScoped<ICreateCustomerUseCase, CreateCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetCustomerByIdUseCase, GetCustomerByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<ICreateCustomerGateway, CreateCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetCustomerByIdGateway, GetCustomerByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetCustomerPageUseCase, GetCustomerPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetCustomerPageGateway, GetCustomerPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateCustomerUseCase, UpdateCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IPatchCustomerUseCase, PatchCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteCustomerUseCase, DeleteCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreCustomerUseCase, RestoreCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedCustomerByIdUseCase, GetDeletedCustomerByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedCustomerPageUseCase, GetDeletedCustomerPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateCustomerGateway, UpdateCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteCustomerGateway, DeleteCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreCustomerGateway, RestoreCustomerProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedCustomerByIdGateway, GetDeletedCustomerByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedCustomerPageGateway, GetDeletedCustomerPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<CustomerRepository, CustomerRepository>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<PersistenceTransaction, PersistenceTransaction>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetCustomerPageByRegionUseCase, GetCustomerPageByRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesCustomerThenReadsItBack()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var read = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/customers/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        AssertAuditedResponse(read);
    }

    [Fact]
    public async Task PagesCustomersAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var page = await client.GetAsync("/customers", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        AssertAuditedPage(page);
    }

    [Fact]
    public async Task SortsCustomersAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/customers", content, cancellationToken);
        using var sorted = await client.GetAsync("/customers?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/customers?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        AssertAuditedPage(sorted);
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesCustomerThenDeletesIt()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        using var created = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/customers/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/customers/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        AssertAuditedResponse(replaced);
        Assert.Equal(200, (int)read.StatusCode);
        AssertAuditedResponse(read);
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RejectsCustomerThatRepeatsAnIdentifier()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        using var created = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/customers", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new HttpRequestMessage(HttpMethod.Post, "/customers")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"),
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
    public async Task RegistersTheOrderServicesWithScopedLifetimes()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertScoped<ICreateOrderUseCase, CreateOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderByIdUseCase, GetOrderByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<ICreateOrderGateway, CreateOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderByIdGateway, GetOrderByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderPageUseCase, GetOrderPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderPageGateway, GetOrderPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateOrderUseCase, UpdateOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IPatchOrderUseCase, PatchOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteOrderUseCase, DeleteOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreOrderUseCase, RestoreOrderUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedOrderByIdUseCase, GetDeletedOrderByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedOrderPageUseCase, GetDeletedOrderPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateOrderGateway, UpdateOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteOrderGateway, DeleteOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreOrderGateway, RestoreOrderProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedOrderByIdGateway, GetDeletedOrderByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedOrderPageGateway, GetDeletedOrderPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<OrderRepository, OrderRepository>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<PersistenceTransaction, PersistenceTransaction>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderPageByBillingCustomerUseCase, GetOrderPageByBillingCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderPageByShippingCustomerUseCase, GetOrderPageByShippingCustomerUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetOrderPageByRegionUseCase, GetOrderPageByRegionUseCase>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesOrderThenReadsItBack()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var read = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/orders/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", await read.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PagesOrdersAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var page = await client.GetAsync("/orders", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await page.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task SortsOrdersAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", cancellationToken);
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var created = await client.PostAsync("/orders", content, cancellationToken);
        using var sorted = await client.GetAsync("/orders?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/orders?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        Assert.Equal("""{"items":[{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}],"page":0,"size":20,"totalItems":1,"totalPages":1}""", await sorted.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesOrderThenDeletesIt()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", cancellationToken);
        using var created = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/orders/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/orders/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", await replaced.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(200, (int)read.StatusCode);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":2.5,"billingCustomerId":"00000000-0000-4000-8000-000000000002","shippingCustomerId":"00000000-0000-4000-8000-000000000001","regionId":"00000000-0000-4000-8000-000000000002"}""", await read.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RejectsOrderThatRepeatsAnIdentifier()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample"}""", cancellationToken);
        await StoreAsync(client, "/regions", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000001","name":"sample","regionId":"00000000-0000-4000-8000-000000000001"}""", cancellationToken);
        await StoreAsync(client, "/customers", """{"id":"00000000-0000-4000-8000-000000000002","name":"sample-2","regionId":"00000000-0000-4000-8000-000000000002"}""", cancellationToken);
        using var created = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/orders", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new HttpRequestMessage(HttpMethod.Post, "/orders")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json"),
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

    private static void AssertAuditedResponse(HttpResponseMessage response)
    {
        using var body = global::System.Text.Json.JsonDocument.Parse(response.Content.ReadAsStringAsync().GetAwaiter().GetResult());
        Assert.True(body.RootElement.GetProperty("createdAt").GetDateTimeOffset() != default);
        Assert.True(body.RootElement.GetProperty("updatedAt").GetDateTimeOffset() != default);
    }

    private static void AssertAuditedPage(HttpResponseMessage response)
    {
        using var body = global::System.Text.Json.JsonDocument.Parse(response.Content.ReadAsStringAsync().GetAwaiter().GetResult());
        var item = Assert.Single(body.RootElement.GetProperty("items").EnumerateArray());
        Assert.True(item.GetProperty("createdAt").GetDateTimeOffset() != default);
        Assert.True(item.GetProperty("updatedAt").GetDateTimeOffset() != default);
    }
    private static void AssertScoped<TService, TImplementation>(IServiceProvider first, IServiceProvider second)
        where TService : class
    {
        var service = first.GetRequiredService<TService>();

        Assert.IsType<TImplementation>(service);
        Assert.Same(service, first.GetRequiredService<TService>());
        Assert.NotSame(service, second.GetRequiredService<TService>());
    }
}
