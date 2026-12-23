using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetDeletedCustomerByIdProviderTests
{
    [Fact]
    public async Task ReturnsTheDeletedTombstone()
    {
        var repository = new CustomerRepository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new GetDeletedCustomerByIdProvider(repository).ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.NotNull(result);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), result.Id);
        Assert.NotEqual(default, result.DeletedAt);
    }
}
