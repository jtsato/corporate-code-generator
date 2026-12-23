using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Domains.Customers.UseCases;

public sealed class GetDeletedCustomerByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheTombstoneFromTheGateway()
    {
        var tombstone = new CustomerTombstone
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
            DeletedAt = DateTimeOffset.UtcNow,
        };
        var gateway = new FakeGateway(tombstone);
        var result = await new GetDeletedCustomerByIdUseCase(gateway).ExecuteAsync(
            new GetDeletedCustomerByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") },
            TestContext.Current.CancellationToken);
        Assert.Same(tombstone, result);
    }

    private sealed class FakeGateway(CustomerTombstone? result) : IGetDeletedCustomerByIdGateway
    {
        public Task<CustomerTombstone?> ExecuteAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(result);
    }
}
