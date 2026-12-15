using Microsoft.AspNetCore.Builder;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Exceptions;

public sealed class WebApiExceptionHandlerTests
{
    [Fact]
    public async Task ReturnsAnInternalServerErrorWithoutDetails()
    {
        await using var host = await WebApiTestHost.StartAsync(
            _ => { },
            endpoints => endpoints.MapGet("/failure", string () => throw new InvalidOperationException("sensitive detail")));
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await host.Client.GetAsync("/failure", cancellationToken);

        Assert.Equal(500, (int)response.StatusCode);
        Assert.Equal("""{"code":500,"message":"Internal server error.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }
}
