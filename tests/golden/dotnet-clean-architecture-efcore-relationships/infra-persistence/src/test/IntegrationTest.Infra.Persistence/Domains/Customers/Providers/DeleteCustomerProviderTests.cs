using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class DeleteCustomerProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfCustomerAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private CustomerRepository Repository() => database.Services.GetRequiredService<CustomerRepository>();
    [Fact]
    public async Task RemovesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new DeleteCustomerProvider(repository, new FixedClock(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.NotNull(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsFalseForAnUnknownIdentifier()
    {
        var provider = new DeleteCustomerProvider(Repository(), new FixedClock(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.False(result);
    }

    [Fact]
    public async Task KeepsTheDeletedIdentifierReserved()
    {
        var repository = Repository();
        var provider = new DeleteCustomerProvider(repository, new FixedClock(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);
        await Assert.ThrowsAsync<global::Io.Example.Diamond.Core.Commons.Exceptions.ConflictException>(
            () => repository.AddAsync(Stored(), cancellationToken));

        var page = await new GetCustomerPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([OtherModel()], page.Items);
    }

    [Fact]
    public async Task RemovesNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new DeleteCustomerProvider(repository, new FixedClock(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static CustomerEntity Stored()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static CustomerEntity Other()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Customer StoredModel()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }

    private static Customer OtherModel()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
            CreatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
            UpdatedAt = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero),
        };
    }
    private sealed class FixedClock : IClock
    {
        public DateTimeOffset GetUtcNow() => new(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
    }
}
