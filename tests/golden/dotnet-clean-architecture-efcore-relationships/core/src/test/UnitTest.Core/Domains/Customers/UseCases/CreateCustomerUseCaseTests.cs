using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;using Io.Example.Diamond.Core.Commons.Time;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Customers.UseCases;

public sealed class CreateCustomerUseCaseTests
{
    [Fact]
    public async Task CreatesTheEntityThroughTheGateway()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway, new FixedClock());
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };
        var expected = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),            CreatedAt = FixedClock.Timestamp,
            UpdatedAt = FixedClock.Timestamp,
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway, new FixedClock());
        var command = new CreateCustomerCommand
        {
            Id = null,
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingName()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway, new FixedClock());
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = null,
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("name", "customer.name.required", "Name is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingRegionId()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway, new FixedClock());
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = null,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("regionId", "customer.regionId.required", "regionId is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeCreateCustomerGateway : ICreateCustomerGateway
    {
        public List<Customer> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Customer> ExecuteAsync(Customer entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(entity);
        }
    }
    private sealed class FixedClock : IClock
    {
        public static readonly DateTimeOffset Timestamp = new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);

        public DateTimeOffset GetUtcNow() => Timestamp;
    }
}
