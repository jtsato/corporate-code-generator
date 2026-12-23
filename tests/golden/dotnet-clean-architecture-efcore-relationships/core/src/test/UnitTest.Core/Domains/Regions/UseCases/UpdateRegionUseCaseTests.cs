using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class UpdateRegionUseCaseTests
{
    [Fact]
    public async Task ReplacesTheEntityThroughTheGateway()
    {
        var gateway = new FakeUpdateRegionGateway(found: true);
        var useCase = new UpdateRegionUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new UpdateRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
        };
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayReplacesNothing()
    {
        var gateway = new FakeUpdateRegionGateway(found: false);
        var useCase = new UpdateRegionUseCase(gateway);
        var command = new UpdateRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("region.not-found", exception.MessageKey);
        Assert.Equal("Region was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeUpdateRegionGateway(found: true);
        var useCase = new UpdateRegionUseCase(gateway);
        var command = new UpdateRegionCommand
        {
            Id = null,
            Name = "sample",
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    [Fact]
    public async Task RejectsAMissingName()
    {
        var gateway = new FakeUpdateRegionGateway(found: true);
        var useCase = new UpdateRegionUseCase(gateway);
        var command = new UpdateRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = null,
        };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("name", "region.name.required", "Name is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeUpdateRegionGateway : IUpdateRegionGateway
    {
        private readonly bool found;

        public FakeUpdateRegionGateway(bool found)
        {
            this.found = found;
        }

        public List<Region> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Region?> ExecuteAsync(Region entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult<Region?>(found ? entity : null);
        }
    }
}
