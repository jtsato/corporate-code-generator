using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.EntryPoint.WebApi.Commons;

public sealed class WebApiTestHost : IAsyncDisposable
{
    private readonly WebApplication application;

    private WebApiTestHost(WebApplication application)
    {
        this.application = application;
        Client = application.GetTestClient();
    }

    public HttpClient Client { get; }

    public static async Task<WebApiTestHost> StartAsync(
        Action<IServiceCollection> configureServices,
        Action<IEndpointRouteBuilder> mapEndpoints)
    {
        ArgumentNullException.ThrowIfNull(configureServices);
        ArgumentNullException.ThrowIfNull(mapEndpoints);

        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions { EnvironmentName = "Production" });
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddWebApi(builder.Configuration);
        configureServices(builder.Services);

        var application = builder.Build();
        application.UseWebApi(builder.Configuration);
        mapEndpoints(application);
        await application.StartAsync();

        return new WebApiTestHost(application);
    }

    public async ValueTask DisposeAsync()
    {
        Client.Dispose();
        await application.DisposeAsync();
    }
}
