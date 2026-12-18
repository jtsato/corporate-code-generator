using Io.Github.Jtsato.Walletservice.Bootstrap;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap.Commons;

public sealed class CompositionRootTests
{
    [Fact]
    public async Task RegistersTheWalletServicesWithScopedLifetimes()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();

        AssertScoped<ICreateWalletUseCase, CreateWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetWalletByIdUseCase, GetWalletByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<ICreateWalletGateway, CreateWalletProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetWalletByIdGateway, GetWalletByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetWalletPageUseCase, GetWalletPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetWalletPageGateway, GetWalletPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateWalletUseCase, UpdateWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IPatchWalletUseCase, PatchWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteWalletUseCase, DeleteWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreWalletUseCase, RestoreWalletUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedWalletByIdUseCase, GetDeletedWalletByIdUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedWalletPageUseCase, GetDeletedWalletPageUseCase>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IUpdateWalletGateway, UpdateWalletProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IDeleteWalletGateway, DeleteWalletProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IRestoreWalletGateway, RestoreWalletProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedWalletByIdGateway, GetDeletedWalletByIdProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<IGetDeletedWalletPageGateway, GetDeletedWalletPageProvider>(first.ServiceProvider, second.ServiceProvider);
        AssertScoped<WalletRepository, WalletRepository>(first.ServiceProvider, second.ServiceProvider);
    }

    [Fact]
    public async Task CreatesWalletThenReadsItBack()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");

        using var created = await client.PostAsync("/wallets", content, cancellationToken);
        using var read = await client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal("/wallets/00000000-0000-4000-8000-000000000001", created.Headers.Location?.OriginalString);
        Assert.Equal(200, (int)read.StatusCode);
        AssertAuditedResponse(read);
    }

    [Fact]
    public async Task PagesWalletsAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");

        using var created = await client.PostAsync("/wallets", content, cancellationToken);
        using var page = await client.GetAsync("/wallets", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)page.StatusCode);
        AssertAuditedPage(page);
    }

    [Fact]
    public async Task SortsWalletsAfterCreatingOne()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json");

        using var created = await client.PostAsync("/wallets", content, cancellationToken);
        using var sorted = await client.GetAsync("/wallets?sort=id:desc", cancellationToken);
        using var rejected = await client.GetAsync("/wallets?sort=rejected-field:asc", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)sorted.StatusCode);
        AssertAuditedPage(sorted);
        Assert.Equal(400, (int)rejected.StatusCode);
    }

    [Fact]
    public async Task UpdatesWalletThenDeletesIt()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/wallets", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json"), cancellationToken);
        using var replaced = await client.PutAsync("/wallets/00000000-0000-4000-8000-000000000001", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":2.5}""", null, "application/json"), cancellationToken);
        using var read = await client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var deleted = await client.DeleteAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);
        using var missing = await client.GetAsync("/wallets/00000000-0000-4000-8000-000000000001", cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(200, (int)replaced.StatusCode);
        AssertAuditedResponse(replaced);
        Assert.Equal(200, (int)read.StatusCode);
        AssertAuditedResponse(read);
        Assert.Equal(204, (int)deleted.StatusCode);
        Assert.Equal(404, (int)missing.StatusCode);
    }

    [Fact]
    public async Task RejectsWalletThatRepeatsAnIdentifier()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/wallets", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json"), cancellationToken);
        using var duplicate = await client.PostAsync("/wallets", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json"), cancellationToken);
        using var localizedRequest = new HttpRequestMessage(HttpMethod.Post, "/wallets")
        {
            Content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json"),
        };
        localizedRequest.Headers.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var localized = await client.SendAsync(localizedRequest, cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(409, (int)duplicate.StatusCode);
        Assert.Equal("""{"code":409,"message":"Wallet already exists.","fields":[{"name":"id","message":"Value is already in use."},{"name":"balance","message":"Value is already in use."}]}""", await duplicate.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal(409, (int)localized.StatusCode);
        Assert.Equal("""{"code":409,"message":"Recurso Wallet já existe.","fields":[{"name":"id","message":"O valor já está em uso."},{"name":"balance","message":"O valor já está em uso."}]}""", await localized.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task RejectsWalletThatRepeatsAUniqueValue()
    {
        await using var factory = new EfCoreWebApplicationFactory();
        using var client = factory.CreateClient();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var created = await client.PostAsync("/wallets", new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","balance":1.5}""", null, "application/json"), cancellationToken);
        using var rejected = await client.PostAsync("/wallets", new StringContent("""{"id":"00000000-0000-4000-8000-000000000002","balance":1.5}""", null, "application/json"), cancellationToken);

        Assert.Equal(201, (int)created.StatusCode);
        Assert.Equal(409, (int)rejected.StatusCode);
        Assert.Equal("""{"code":409,"message":"Wallet already exists.","fields":[{"name":"balance","message":"Value is already in use."}]}""", await rejected.Content.ReadAsStringAsync(cancellationToken));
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
