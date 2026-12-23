using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Regions.Providers;

public sealed class GetRegionByIdProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private RegionRepository Repository() => database.Services.GetRequiredService<RegionRepository>();
    [Fact]
    public async Task ReturnsTheStoredEntity()
    {
        var repository = Repository();
        var provider = new GetRegionByIdProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
        await repository.AddAsync(new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        }, cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var provider = new GetRegionByIdProvider(Repository());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.Null(result);
    }

    [Fact]
    public async Task ThrowsWhenCanceled()
    {
        var provider = new GetRegionByIdProvider(Repository());

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));
    }
}
