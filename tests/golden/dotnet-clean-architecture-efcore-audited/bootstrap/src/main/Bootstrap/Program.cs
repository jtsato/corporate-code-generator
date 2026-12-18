using Io.Github.Jtsato.Walletservice.Bootstrap.Commons;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons;

using Io.Github.Jtsato.Walletservice.Infra.Persistence.Database;

namespace Io.Github.Jtsato.Walletservice.Bootstrap;

public sealed class Program
{
    private Program() { }

    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.Services.AddCore();
        builder.Services.AddInfraPersistence(builder.Configuration);
        builder.Services.AddWebApi(builder.Configuration);
        builder.Services.AddOpenApi();

        var application = builder.Build();
        await application.Services.EnsureDevelopmentDatabaseAsync(application.Environment);
        application.UseWebApi(builder.Configuration);
        if (application.Environment.IsDevelopment()) application.MapOpenApi();
        application.MapWebApi();
        await application.RunAsync();
    }
}
