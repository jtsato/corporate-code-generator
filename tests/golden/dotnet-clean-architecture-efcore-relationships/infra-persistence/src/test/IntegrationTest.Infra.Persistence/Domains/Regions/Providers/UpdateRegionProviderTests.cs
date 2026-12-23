using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Regions.Providers;

public sealed class UpdateRegionProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private RegionRepository Repository() => database.Services.GetRequiredService<RegionRepository>();
    [Fact]
    public async Task ReplacesTheStoredEntity()
    {
        var repository = Repository();
        var provider = new UpdateRegionProvider(repository);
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
        var provider = new UpdateRegionProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await provider.ExecuteAsync(Updated(), cancellationToken);

        Assert.Null(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task KeepsThePositionOfTheReplacedEntity()
    {
        var repository = Repository();
        var provider = new UpdateRegionProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(StoredModel(), cancellationToken);

        var page = await new GetRegionPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([StoredModel(), OtherModel()], page.Items);
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new UpdateRegionProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(Updated(), new CancellationToken(canceled: true)));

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

    private static RegionEntity StoredUpdated()
    {
        return new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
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

    private static Region Updated()
    {
        return new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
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
