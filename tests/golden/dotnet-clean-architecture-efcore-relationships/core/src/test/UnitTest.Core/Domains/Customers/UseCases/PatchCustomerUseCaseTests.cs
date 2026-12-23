using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;using Io.Example.Diamond.Core.Commons.Time;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Customers.UseCases;

public sealed class PatchCustomerUseCaseTests
{
    [Fact]
    public async Task AppliesTheSuppliedValueAndKeepsTheRest()
    {
        var gateway = new FakePatchCustomerGateways(Stored());
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new PatchCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            NameProvided = true,
        };
        var expected = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),            CreatedAt = null,
            UpdatedAt = FixedClock.Timestamp,
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsNameSuppliedAsNull()
    {
        var gateway = new FakePatchCustomerGateways(Stored());
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var command = new PatchCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = null,
            NameProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("name", "customer.name.required", "Name is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsRegionIdSuppliedAsNull()
    {
        var gateway = new FakePatchCustomerGateways(Stored());
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var command = new PatchCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            RegionId = null,
            RegionIdProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("regionId", "customer.regionId.required", "regionId is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAnEmptyPatch()
    {
        var gateway = new FakePatchCustomerGateways(Stored());
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var command = new PatchCustomerCommand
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
        var gateway = new FakePatchCustomerGateways(Stored());
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var command = new PatchCustomerCommand
        {
            Name = "sample-2",
            NameProvided = true,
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
        var gateway = new FakePatchCustomerGateways(null);
        var useCase = new PatchCustomerUseCase(gateway, gateway, new FixedClock());
        var command = new PatchCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            NameProvided = true,
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Equal("Customer was not found.", exception.Message);
        Assert.Empty(gateway.Updated);
    }

    private static Customer Stored()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
    }

    private sealed class FakePatchCustomerGateways : IGetCustomerByIdGateway, IUpdateCustomerGateway
    {
        private readonly Customer? stored;

        public FakePatchCustomerGateways(Customer? stored)
        {
            this.stored = stored;
        }

        public List<Customer> Updated { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        Task<Customer?> IGetCustomerByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(stored);
        }

        Task<Customer?> IUpdateCustomerGateway.ExecuteAsync(Customer entity, CancellationToken cancellationToken)
        {
            Updated.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Customer?>(entity);
        }
    }
    private sealed class FixedClock : IClock
    {
        public static readonly DateTimeOffset Timestamp = new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);

        public DateTimeOffset GetUtcNow() => Timestamp;
    }
}
