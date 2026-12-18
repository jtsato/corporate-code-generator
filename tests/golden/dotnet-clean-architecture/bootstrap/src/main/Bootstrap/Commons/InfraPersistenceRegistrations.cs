using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Bootstrap.Commons;

public static class InfraPersistenceRegistrations
{
    public static IServiceCollection AddInfraPersistence(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<WalletRepository>();
        services.AddSingleton<ICreateWalletGateway, CreateWalletProvider>();
        services.AddSingleton<IGetWalletByIdGateway, GetWalletByIdProvider>();
        services.AddSingleton<IGetWalletPageGateway, GetWalletPageProvider>();
        services.AddSingleton<IUpdateWalletGateway, UpdateWalletProvider>();
        services.AddSingleton<IDeleteWalletGateway, DeleteWalletProvider>();
        services.AddSingleton<IRestoreWalletGateway, RestoreWalletProvider>();
        services.AddSingleton<IGetDeletedWalletByIdGateway, GetDeletedWalletByIdProvider>();
        services.AddSingleton<IGetDeletedWalletPageGateway, GetDeletedWalletPageProvider>();

        return services;
    }
}
