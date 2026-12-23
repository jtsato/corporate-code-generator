using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Orders.UseCases;

public sealed class GetOrderByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheEntityTheGatewayFound()
    {
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        var gateway = new FakeGetOrderByIdGateway(expected);
        var useCase = new GetOrderByIdUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var query = new GetOrderByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var result = await useCase.ExecuteAsync(query, cancellationToken);

        Assert.Same(expected, result);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayFindsNothing()
    {
        var gateway = new FakeGetOrderByIdGateway(null);
        var useCase = new GetOrderByIdUseCase(gateway);
        var query = new GetOrderByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("order.not-found", exception.MessageKey);
        Assert.Equal("Order was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeGetOrderByIdGateway(null);
        var useCase = new GetOrderByIdUseCase(gateway);
        var query = new GetOrderByIdQuery { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeGetOrderByIdGateway : IGetOrderByIdGateway
    {
        private readonly Order? found;

        public FakeGetOrderByIdGateway(Order? found)
        {
            this.found = found;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Order?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(found);
        }
    }
}
