using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class CreateRegionUseCaseTests
{
    [Fact]
    public async Task CreatesTheEntityThroughTheGateway()
    {
        var gateway = new FakeCreateRegionGateway();
        var useCase = new CreateRegionUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new CreateRegionCommand
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };

        var result = await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal(expected, result);
        Assert.Equal([expected], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeCreateRegionGateway();
        var useCase = new CreateRegionUseCase(gateway);
        var command = new CreateRegionCommand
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
        var gateway = new FakeCreateRegionGateway();
        var useCase = new CreateRegionUseCase(gateway);
        var command = new CreateRegionCommand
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

    private sealed class FakeCreateRegionGateway : ICreateRegionGateway
    {
        public List<Region> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Region> ExecuteAsync(Region entity, CancellationToken cancellationToken)
        {
            Received.Add(entity);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(entity);
        }
    }
}
