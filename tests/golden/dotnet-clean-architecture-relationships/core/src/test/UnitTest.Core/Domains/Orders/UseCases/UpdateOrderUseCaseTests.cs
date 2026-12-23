using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Orders.UseCases;

public sealed class UpdateOrderUseCaseTests
{
    [Fact]
    public async Task ReplacesTheEntityThroughTheGateway()
    {
        var gateway = new FakeUpdateOrderGateway(found: true);
        var useCase = new UpdateOrderUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new UpdateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            Status = "sample-2",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayReplacesNothing()
    {
        var gateway = new FakeUpdateOrderGateway(found: false);
        var useCase = new UpdateOrderUseCase(gateway);
        var command = new UpdateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("order.not-found", exception.MessageKey);
        Assert.Equal("Order was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeUpdateOrderGateway(found: true);
        var useCase = new UpdateOrderUseCase(gateway);
        var command = new UpdateOrderCommand
        {
            Id = null,
            Total = 1.5m,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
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
        var gateway = new FakeUpdateOrderGateway(found: true);
        var useCase = new UpdateOrderUseCase(gateway);
        var command = new UpdateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = null,
            Status = "sample",
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("total", "order.total.required", "Total is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingStatus()
    {
        var gateway = new FakeUpdateOrderGateway(found: true);
        var useCase = new UpdateOrderUseCase(gateway);
        var command = new UpdateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = null,
            CustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("status", "order.status.required", "Status is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingCustomerId()
    {
        var gateway = new FakeUpdateOrderGateway(found: true);
        var useCase = new UpdateOrderUseCase(gateway);
        var command = new UpdateOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            Status = "sample",
            CustomerId = null,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("customerId", "order.customerId.required", "customerId is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeUpdateOrderGateway : IUpdateOrderGateway
    {
        private readonly bool found;

        public FakeUpdateOrderGateway(bool found)
        {
            this.found = found;
        }

        public List<Order> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Order?> ExecuteAsync(Order entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Order?>(found ? entity : null);
        }
    }
}
