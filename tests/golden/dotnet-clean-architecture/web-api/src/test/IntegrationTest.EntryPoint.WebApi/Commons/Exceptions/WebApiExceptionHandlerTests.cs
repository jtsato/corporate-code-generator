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

    [Fact]
    public async Task ReturnsTheInternalServerErrorInTheRequestedLocale()
    {
        await using var host = await StartFailingAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");

        using var response = await host.Client.GetAsync("/failure", cancellationToken);

        Assert.Equal(500, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Erro interno do servidor.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task FallsBackToTheDefaultLocaleWithoutEchoingAnUnsupportedTag()
    {
        await using var host = await StartFailingAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "xx-SECRET");

        using var response = await host.Client.GetAsync("/failure", cancellationToken);

        Assert.Equal(500, (int)response.StatusCode);
        Assert.Equal("en", Assert.Single(response.Content.Headers.ContentLanguage));
        Assert.Equal("""{"code":500,"message":"Internal server error.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
    }

    [Fact]
    public async Task PicksTheSupportedLocaleByQualityOverTheClientOrder()
    {
        await using var host = await StartFailingAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "de;q=1.0, pt;q=0.1");

        using var response = await host.Client.GetAsync("/failure", cancellationToken);

        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
    }

    private static Task<WebApiTestHost> StartFailingAsync() =>
        WebApiTestHost.StartAsync(
            _ => { },
            endpoints => endpoints.MapGet("/failure", string () => throw new InvalidOperationException("sensitive detail")));
}
