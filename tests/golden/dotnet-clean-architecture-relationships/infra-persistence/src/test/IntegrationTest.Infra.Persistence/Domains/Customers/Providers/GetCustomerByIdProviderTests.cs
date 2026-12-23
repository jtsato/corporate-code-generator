using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetCustomerByIdProviderTests
{
    [Fact]
    public async Task ReturnsTheStoredEntity()
    {
        var repository = new CustomerRepository();
        var provider = new GetCustomerByIdProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var expected = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var provider = new GetCustomerByIdProvider(new CustomerRepository());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.Null(result);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetCustomerByIdProvider(new CustomerRepository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));
    }
}
