using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

using Io.Github.Jtsato.Walletservice.Infra.Persistence.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace Io.Github.Jtsato.Walletservice.Bootstrap.Commons;

public static class InfraPersistenceRegistrations
{
    public static IServiceCollection AddInfraPersistence(this IServiceCollection services, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Default")));

        services.AddScoped<WalletRepository>();
        services.AddScoped<ICreateWalletGateway, CreateWalletProvider>();
        services.AddScoped<IGetWalletByIdGateway, GetWalletByIdProvider>();
        services.AddScoped<IGetWalletPageGateway, GetWalletPageProvider>();
        services.AddScoped<IUpdateWalletGateway, UpdateWalletProvider>();
        services.AddScoped<IDeleteWalletGateway, DeleteWalletProvider>();
        services.AddScoped<IRestoreWalletGateway, RestoreWalletProvider>();
        services.AddScoped<IGetDeletedWalletByIdGateway, GetDeletedWalletByIdProvider>();
        services.AddScoped<IGetDeletedWalletPageGateway, GetDeletedWalletPageProvider>();
        return services;
    }

    public static async Task EnsureDevelopmentDatabaseAsync(this IServiceProvider services, IHostEnvironment environment)
    {
        if (!environment.IsDevelopment()) return;
        await using var scope = services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureCreatedAsync();
    }
}
