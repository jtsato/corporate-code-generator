using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;
using Xunit;
using Microsoft.Extensions.DependencyInjection;
using Io.Example.Diamond.IntegrationTest.Infra.Persistence.Commons;

namespace Io.Example.Diamond.IntegrationTest.Infra.Persistence.Domains.Regions.Providers;

public sealed class CreateRegionProviderTests : IAsyncLifetime
{
    private readonly EfCoreTestDatabase database = new();

    public async ValueTask InitializeAsync() => await database.InitializeAsync();

    public async ValueTask DisposeAsync() => await database.DisposeAsync();

    private RegionRepository Repository() => database.Services.GetRequiredService<RegionRepository>();
    [Fact]
    public async Task StoresTheEntityThroughTheRepository()
    {
        var repository = Repository();
        var provider = new CreateRegionProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
        var expected = new RegionEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(expected, await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task RejectsAnIdentifierAlreadyStored()
    {
        var repository = Repository();
        var provider = new CreateRegionProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
        await provider.ExecuteAsync(model, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(model, cancellationToken));

        Assert.Equal("region.already-exists", exception.MessageKey);
        Assert.Equal("Region already exists.", exception.Message);
        Assert.Equal(["id"], exception.Violations.Select(violation => violation.Field));
        Assert.All(exception.Violations, violation => Assert.Equal("common.conflict.value.duplicate", violation.MessageKey));
    }

    [Fact]
    public async Task ReportsAValueStoredAfterTheCheckAsAConflict()
    {
        var provider = new CreateRegionProvider(Repository());
        database.FailInsertsWith("23505");

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));

        Assert.Equal("region.already-exists", exception.MessageKey);
    }

    [Fact]
    public async Task DoesNotReportAnotherDatabaseFailureAsAConflict()
    {
        var provider = new CreateRegionProvider(Repository());
        database.FailInsertsWith("42703");

        await Assert.ThrowsAsync<global::Microsoft.EntityFrameworkCore.DbUpdateException>(
            () => provider.ExecuteAsync(Sample(), TestContext.Current.CancellationToken));
    }

    private static Region Sample() => new()
    {
        Id = new Guid("00000000-0000-4000-8000-000000000001"),
        Name = "sample",
    };

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = Repository();
        var provider = new CreateRegionProvider(repository);
        var model = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(model, new CancellationToken(canceled: true)));

        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));
    }
}
