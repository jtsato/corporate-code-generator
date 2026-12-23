using Io.Github.Jtsato.Customerorderservice.Bootstrap.Commons;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons;

namespace Io.Github.Jtsato.Customerorderservice.Bootstrap;

public sealed class Program
{
    private Program()
    {
    }

    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        builder.Services.AddCore();
        builder.Services.AddInfraPersistence();
        builder.Services.AddWebApi(builder.Configuration);
        builder.Services.AddOpenApi();

        var application = builder.Build();

        application.UseWebApi(builder.Configuration);
        if (application.Environment.IsDevelopment())
        {
            application.MapOpenApi();
        }
        application.MapWebApi();

        await application.RunAsync();
    }
}
