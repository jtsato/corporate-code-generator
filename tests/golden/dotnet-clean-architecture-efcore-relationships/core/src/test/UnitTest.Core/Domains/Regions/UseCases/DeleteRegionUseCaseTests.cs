using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class DeleteRegionUseCaseTests
{
    [Fact]
    public async Task DeletesTheEntityThroughTheGateway()
    {
        var gateway = new FakeDeleteRegionGateway(deleted: true);
        var useCase = new DeleteRegionUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var command = new DeleteRegionCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        await useCase.ExecuteAsync(command, cancellationToken);

        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayDeletesNothing()
    {
        var gateway = new FakeDeleteRegionGateway(deleted: false);
        var useCase = new DeleteRegionUseCase(gateway);
        var command = new DeleteRegionCommand { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("region.not-found", exception.MessageKey);
        Assert.Equal("Region was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeDeleteRegionGateway(deleted: true);
        var useCase = new DeleteRegionUseCase(gateway);
        var command = new DeleteRegionCommand { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(command, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeDeleteRegionGateway : IDeleteRegionGateway
    {
        private readonly bool deleted;

        public FakeDeleteRegionGateway(bool deleted)
        {
            this.deleted = deleted;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(deleted);
        }
    }
}
