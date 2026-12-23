using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Orders.UseCases;

public sealed class GetDeletedOrderByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheTombstoneFromTheGateway()
    {
        var tombstone = new OrderTombstone
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            DeletedAt = DateTimeOffset.UtcNow,
        };
        var gateway = new FakeGateway(tombstone);
        var result = await new GetDeletedOrderByIdUseCase(gateway).ExecuteAsync(
            new GetDeletedOrderByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Same(tombstone, result);
    }

    private sealed class FakeGateway(OrderTombstone? result) : IGetDeletedOrderByIdGateway
    {
        public Task<OrderTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
