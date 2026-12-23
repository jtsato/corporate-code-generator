using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Orders.Commands;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Orders.UseCases;

public sealed class PatchOrderUseCaseTests
{
    [Fact]
    public async Task AppliesTheSuppliedValueAndKeepsTheRest()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            TotalProvided = true,
        };
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ClearsShippingCustomerIdWhenSuppliedAsNull()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = null,
            ShippingCustomerIdProvided = true,
        };
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = null,
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var result = await useCase.ExecuteAsync(command, TestContext.Current.CancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
    }

    [Fact]
    public async Task ClearsRegionIdWhenSuppliedAsNull()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            RegionId = null,
            RegionIdProvided = true,
        };
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = null,
        };

        var result = await useCase.ExecuteAsync(command, TestContext.Current.CancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
    }

    [Fact]
    public async Task RejectsTotalSuppliedAsNull()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = null,
            TotalProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("total", "order.total.required", "Total is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsBillingCustomerIdSuppliedAsNull()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            BillingCustomerId = null,
            BillingCustomerIdProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("billingCustomerId", "order.billingCustomerId.required", "billingCustomerId is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAnEmptyPatch()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakePatchOrderGateways(Stored());
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Total = 2.5m,
            TotalProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("id", "common.identifier.required", "Identifier is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheEntityIsNotStored()
    {
        var gateway = new FakePatchOrderGateways(null);
        var useCase = new PatchOrderUseCase(gateway, gateway);
        var command = new PatchOrderCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 2.5m,
            TotalProvided = true,
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("order.not-found", exception.MessageKey);
        Assert.Equal("Order was not found.", exception.Message);
        Assert.Empty(gateway.Updated);
    }

    private static Order Stored()
    {
        return new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private sealed class FakePatchOrderGateways : IGetOrderByIdGateway, IUpdateOrderGateway
    {
        private readonly Order? stored;

        public FakePatchOrderGateways(Order? stored)
        {
            this.stored = stored;
        }

        public List<Order> Updated { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        Task<Order?> IGetOrderByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(stored);
        }

        Task<Order?> IUpdateOrderGateway.ExecuteAsync(Order entity, CancellationToken cancellationToken)
        {
            Updated.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Order?>(entity);
        }
    }
}
