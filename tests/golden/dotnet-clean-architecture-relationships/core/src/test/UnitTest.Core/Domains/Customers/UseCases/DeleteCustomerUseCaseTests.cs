using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

public sealed class DeleteCustomerUseCaseTests
{
    [Fact]
    public async Task DeletesTheEntityThroughTheGateway()
    {
        var gateway = new FakeDeleteCustomerGateway(deleted: true);
        var useCase = new DeleteCustomerUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new DeleteCustomerCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayDeletesNothing()
    {
        var gateway = new FakeDeleteCustomerGateway(deleted: false);
        var useCase = new DeleteCustomerUseCase(gateway);
        var command = new DeleteCustomerCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("customer.not-found", exception.MessageKey);
        Assert.Equal("Customer was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeDeleteCustomerGateway(deleted: true);
        var useCase = new DeleteCustomerUseCase(gateway);
        var command = new DeleteCustomerCommand { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeDeleteCustomerGateway : IDeleteCustomerGateway
    {
        private readonly bool deleted;

        public FakeDeleteCustomerGateway(bool deleted)
        {
            this.deleted = deleted;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(deleted);
        }
    }
}
