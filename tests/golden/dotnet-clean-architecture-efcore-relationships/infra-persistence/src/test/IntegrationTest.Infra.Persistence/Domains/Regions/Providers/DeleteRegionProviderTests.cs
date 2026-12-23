using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Regions.Providers;

public sealed class DeleteRegionProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private RegionRepository Repository() => database.Services.GetRequiredService<RegionRepository>();
    [Fact]
    public async Task RemovesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new DeleteRegionProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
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
        var provider = new DeleteRegionProvider(Repository(), database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.False(result);
    }

    [Fact]
    public async Task KeepsTheDeletedIdentifierReserved()
    {
        var repository = Repository();
        var provider = new DeleteRegionProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);
        await Assert.ThrowsAsync<global::Io.Example.Diamond.Core.Commons.Exceptions.ConflictException>(
            () => repository.AddAsync(Stored(), cancellationToken));

        var page = await new GetRegionPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([OtherModel()], page.Items);
    }

    [Fact]
    public async Task RemovesNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new DeleteRegionProvider(repository, database.Services.GetRequiredService<CustomerRepository>(), database.Services.GetRequiredService<OrderRepository>(), database.Services.GetRequiredService<PersistenceTransaction>());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static RegionEntity Stored()
    {
        return new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
    }

    private static RegionEntity Other()
    {
        return new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
        };
    }

    private static Region StoredModel()
    {
        return new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
    }

    private static Region OtherModel()
    {
        return new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
        };
    }
}
