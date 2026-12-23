using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

public sealed class GetCustomerByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheEntityTheGatewayFound()
    {
        var expected = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
        var gateway = new FakeGetCustomerByIdGateway(expected);
        var useCase = new GetCustomerByIdUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var query = new GetCustomerByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var result = await useCase.ExecuteAsync(query, cancellationToken);

        Assert.Same(expected, result);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayFindsNothing()
    {
        var gateway = new FakeGetCustomerByIdGateway(null);
        var useCase = new GetCustomerByIdUseCase(gateway);
        var query = new GetCustomerByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Equal("Customer was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeGetCustomerByIdGateway(null);
        var useCase = new GetCustomerByIdUseCase(gateway);
        var query = new GetCustomerByIdQuery { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeGetCustomerByIdGateway : IGetCustomerByIdGateway
    {
        private readonly Customer? found;

        public FakeGetCustomerByIdGateway(Customer? found)
        {
            this.found = found;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Customer?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(found);
        }
    }
}
