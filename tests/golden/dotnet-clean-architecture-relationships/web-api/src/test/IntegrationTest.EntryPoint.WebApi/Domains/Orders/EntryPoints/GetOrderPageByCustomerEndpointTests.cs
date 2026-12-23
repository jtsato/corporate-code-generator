using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.EntryPoints;
using Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class GetOrderPageByCustomerEndpointTests
{
    [Fact]
    public async Task ListsTheRecordsOfTheParentInThePathWithTheDefaultPaging()
    {
        var useCase = new FakeUseCase();
        await using var host = await StartAsync(useCase);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/00000000-0000-4000-8000-000000000001/orders", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("""{"items":[],"page":0,"size":20,"totalItems":0,"totalPages":0}""", await response.Content.ReadAsStringAsync(cancellationToken));
        var received = Assert.Single(useCase.Received);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), received.CustomerId);
        Assert.Null(received.Page);
        Assert.Null(received.Size);
        Assert.Empty(received.Filter!.Conditions);
        Assert.Empty(received.Sort!);
    }

    [Fact]
    public async Task PassesThePageTheFilterAndTheSortToTheUseCase()
    {
        var useCase = new FakeUseCase();
        await using var host = await StartAsync(useCase);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/00000000-0000-4000-8000-000000000001/orders?page=2&size=5&filter=id:eq:00000000-0000-4000-8000-000000000001&sort=id:desc", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        var received = Assert.Single(useCase.Received);
        Assert.Equal(2, received.Page);
        Assert.Equal(5, received.Size);
        Assert.Equal("id", Assert.Single(received.Filter!.Conditions).Field);
        Assert.Equal([new SortOrder("id", SortDirection.Descending)], received.Sort);
    }

    [Fact]
    public async Task RejectsAMalformedIdentifierWithoutEchoingIt()
    {
        var useCase = new FakeUseCase();
        await using var host = await StartAsync(useCase);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/customers/rejected-value/orders", cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(useCase.Received);
    }

    private static Task<WebApiTestHost> StartAsync(FakeUseCase useCase) =>
        WebApiTestHost.StartAsync(
            services => services.AddSingleton<IGetOrderPageByCustomerUseCase>(useCase),
            endpoints => endpoints.MapOrderEndpoints());

    private sealed class FakeUseCase : IGetOrderPageByCustomerUseCase
    {
        public List<GetOrderPageByCustomerQuery> Received { get; } = [];

        public Task<PageResult<Order>> ExecuteAsync(GetOrderPageByCustomerQuery query, CancellationToken cancellationToken)
        {
            Received.Add(query);

            return Task.FromResult(new PageResult<Order>([], PageRequest.DefaultPage, PageRequest.DefaultSize, 0));
        }
    }
}
