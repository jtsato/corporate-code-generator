using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class PatchRegionUseCaseTests
{
    [Fact]
    public async Task AppliesTheSuppliedValueAndKeepsTheRest()
    {
        var gateway = new FakePatchRegionGateways(Stored());
        var useCase = new PatchRegionUseCase(gateway, gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new PatchRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            NameProvided = true,
        };
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Updated);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsNameSuppliedAsNull()
    {
        var gateway = new FakePatchRegionGateways(Stored());
        var useCase = new PatchRegionUseCase(gateway, gateway);
        var command = new PatchRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = null,
            NameProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("name", "region.name.required", "Name is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAnEmptyPatch()
    {
        var gateway = new FakePatchRegionGateways(Stored());
        var useCase = new PatchRegionUseCase(gateway, gateway);
        var command = new PatchRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakePatchRegionGateways(Stored());
        var useCase = new PatchRegionUseCase(gateway, gateway);
        var command = new PatchRegionCommand
        {
            Name = "sample-2",
            NameProvided = true,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal(
            [
                new FieldViolation("id", "common.identifier.required", "Identifier is required."),
            ],
            exception.Violations);
        Assert.Empty(gateway.Updated);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheEntityIsNotStored()
    {
        var gateway = new FakePatchRegionGateways(null);
        var useCase = new PatchRegionUseCase(gateway, gateway);
        var command = new PatchRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            NameProvided = true,
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("region.not-found", exception.MessageKey);
        Assert.Equal("Region was not found.", exception.Message);
        Assert.Empty(gateway.Updated);
    }

    private static Region Stored()
    {
        return new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
    }

    private sealed class FakePatchRegionGateways : IGetRegionByIdGateway, IUpdateRegionGateway
    {
        private readonly Region? stored;

        public FakePatchRegionGateways(Region? stored)
        {
            this.stored = stored;
        }

        public List<Region> Updated { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        Task<Region?> IGetRegionByIdGateway.ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            return Task.FromResult(stored);
        }

        Task<Region?> IUpdateRegionGateway.ExecuteAsync(Region entity, CancellationToken cancellationToken)
        {
            Updated.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Region?>(entity);
        }
    }
}
