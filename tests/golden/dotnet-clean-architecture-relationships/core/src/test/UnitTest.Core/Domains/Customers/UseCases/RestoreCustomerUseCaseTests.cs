using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

public sealed class RestoreCustomerUseCaseTests
{
    [Fact]
    public async Task RestoresThroughTheGateway()
    {
        var gateway = new FakeGateway(true);
        await new RestoreCustomerUseCase(gateway).ExecuteAsync(
            new RestoreCustomerCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
    }

    private sealed class FakeGateway(bool result) : IRestoreCustomerGateway
    {
        public List<Guid> Received { get; } = [];
        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            return Task.FromResult(result);
        }
    }
}
