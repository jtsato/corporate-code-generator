using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class GetDeletedCustomerPageProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();
    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfCustomerAsync();
    public async ValueTask DisposeAsync() => await database.DisposeAsync();
    private CustomerRepository Repository() => database.Services.GetRequiredService<CustomerRepository>();
    [Fact]
    public async Task PagesDeletedTombstonesOnly()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);

        var result = await new GetDeletedCustomerPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Single(result.Items);
        Assert.Equal(new Guid("00000000-0000-4000-8000-000000000001"), result.Items[0].Id);
    }

    [Fact]
    public async Task KeepsTheOrderWhateverTheDatabaseReadsFirst()
    {
        var repository = Repository();
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.AddAsync(new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        }, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000002"), DateTimeOffset.UtcNow, cancellationToken);
        await repository.SoftDeleteAsync(new Guid("00000000-0000-4000-8000-000000000001"), DateTimeOffset.UtcNow, cancellationToken);
        var provider = new GetDeletedCustomerPageProvider(repository);
        var before = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        // SQLite then returns the rows of a query without an order the other way round.
        await database.ReverseUnorderedReadsAsync(cancellationToken);
        var after = await provider.ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);

        Assert.Equal(2, before.Items.Count);
        Assert.Equal(before.Items, after.Items);
        Assert.Empty((await provider.ExecuteAsync(new PageRequest(67108864, 64), FilterExpression.Empty, cancellationToken)).Items);
    }
}
