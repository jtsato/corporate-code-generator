using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Xunit;

namespace Io.Example.Diamond.UnitTest.Core.Domains.Regions.UseCases;

public sealed class GetRegionByIdUseCaseTests
{
    [Fact]
    public async Task ReturnsTheEntityTheGatewayFound()
    {
        var expected = new Region
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
        };
        var gateway = new FakeGetRegionByIdGateway(expected);
        var useCase = new GetRegionByIdUseCase(gateway);
        var cancellationToken = TestContext.Current.CancellationToken;
        var query = new GetRegionByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var result = await useCase.ExecuteAsync(query, cancellationToken);

        Assert.Same(expected, result);
        Assert.Equal([new Guid("00000000-0000-4000-8000-000000000001")], gateway.Received);
        Assert.Equal(cancellationToken, gateway.ReceivedCancellationToken);
    }

    [Fact]
    public async Task ThrowsNotFoundWhenTheGatewayFindsNothing()
    {
        var gateway = new FakeGetRegionByIdGateway(null);
        var useCase = new GetRegionByIdUseCase(gateway);
        var query = new GetRegionByIdQuery { Id = new Guid("00000000-0000-4000-8000-000000000001") };

        var exception = await Assert.ThrowsAsync<NotFoundException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("region.not-found", exception.MessageKey);
        Assert.Equal("Region was not found.", exception.Message);
    }

    [Fact]
    public async Task RejectsAMissingId()
    {
        var gateway = new FakeGetRegionByIdGateway(null);
        var useCase = new GetRegionByIdUseCase(gateway);
        var query = new GetRegionByIdQuery { Id = null };

        var exception = await Assert.ThrowsAsync<ValidationException>(
            () => useCase.ExecuteAsync(query, TestContext.Current.CancellationToken));

        Assert.Equal("common.error.invalid-request", exception.MessageKey);
        Assert.Equal([new FieldViolation("id", "common.identifier.required", "Identifier is required.")], exception.Violations);
        Assert.Empty(gateway.Received);
    }

    private sealed class FakeGetRegionByIdGateway : IGetRegionByIdGateway
    {
        private readonly Region? found;

        public FakeGetRegionByIdGateway(Region? found)
        {
            this.found = found;
        }

        public List<Guid> Received { get; } = [];

        public CancellationToken ReceivedCancellationToken { get; private set; }

        public Task<Region?> ExecuteAsync(Guid id, CancellationToken cancellationToken)
        {
            Received.Add(id);
            ReceivedCancellationToken = cancellationToken;

            return Task.FromResult(found);
        }
    }
}
