using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class UpdateCustomerProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeWithParentsOfCustomerAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private CustomerRepository Repository() => database.Services.GetRequiredService<CustomerRepository>();
    [Fact]
    public async Task ReplacesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new UpdateCustomerProvider(repository, database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        var model = Updated();

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(StoredUpdated(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var repository = Repository();
        var provider = new UpdateCustomerProvider(repository, database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await provider.ExecuteAsync(Updated(), cancellationToken);

        Assert.Null(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task KeepsThePositionOfTheReplacedEntity()
    {
        var repository = Repository();
        var provider = new UpdateCustomerProvider(repository, database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(StoredModel(), cancellationToken);

        var page = await new GetCustomerPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([StoredModel(), OtherModel()], page.Items);
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new UpdateCustomerProvider(repository, database.Services.GetRequiredService<RegionRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(Updated(), new CancellationToken(canceled: true)));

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

    private static CustomerEntity StoredUpdated()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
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

    private static Customer Updated()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            RegionId = new Guid("00000000-0000-4000-8000-000000000002"),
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
}
