using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

public sealed class CreateCustomerUseCaseTests
{
    [Fact]
    public async Task CreatesTheEntityThroughTheGateway()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
        var expected = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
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
        var useCase = new CreateCustomerUseCase(gateway);
        var command = new CreateCustomerCommand
        {
            Id = null,
            Name = "sample",
            Email = "sample",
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
        var useCase = new CreateCustomerUseCase(gateway);
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = null,
            Email = "sample",
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("name", "customer.name.required", "Name is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingEmail()
    {
        var gateway = new FakeCreateCustomerGateway();
        var useCase = new CreateCustomerUseCase(gateway);
        var command = new CreateCustomerCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = null,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("email", "customer.email.required", "Email is required.")], exception.Violations);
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
}
