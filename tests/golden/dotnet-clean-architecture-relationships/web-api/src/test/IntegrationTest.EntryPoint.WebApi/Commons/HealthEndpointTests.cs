using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons;

public sealed class HealthEndpointTests
{
    [Fact]
    public async Task ReportsLive()
    {
        await using var host = await WebApiTestHost.StartAsync(static _ => { }, static endpoints => endpoints.MapHealthEndpoints());
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/health-check/live", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("text/plain", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task ReportsReady()
    {
        await using var host = await WebApiTestHost.StartAsync(static _ => { }, static endpoints => endpoints.MapHealthEndpoints());
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/health-check/ready", cancellationToken);

        Assert.Equal(200, (int)response.StatusCode);
        Assert.Equal("text/plain", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync(cancellationToken));
    }
}
