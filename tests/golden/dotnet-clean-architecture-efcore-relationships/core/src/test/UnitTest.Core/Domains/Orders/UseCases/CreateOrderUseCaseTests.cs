using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Orders.UseCases;

public sealed class CreateOrderUseCaseTests
{
    [Fact]
    public async Task CreatesTheEntityThroughTheGateway()
    {
        var gateway = new FakeCreateOrderGateway();
        var useCase = new CreateOrderUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new CreateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeCreateOrderGateway();
        var useCase = new CreateOrderUseCase(gateway);
        var command = new CreateOrderCommand
        {
            Id = null,
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingTotal()
    {
        var gateway = new FakeCreateOrderGateway();
        var useCase = new CreateOrderUseCase(gateway);
        var command = new CreateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = null,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("total", "order.total.required", "Total is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingBillingCustomerId()
    {
        var gateway = new FakeCreateOrderGateway();
        var useCase = new CreateOrderUseCase(gateway);
        var command = new CreateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = null,
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("billingCustomerId", "order.billingCustomerId.required", "billingCustomerId is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeCreateOrderGateway : ICreateOrderGateway
    {
        public List<Order> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Order> ExecuteAsync(Order entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(entity);
        }
    }
}
