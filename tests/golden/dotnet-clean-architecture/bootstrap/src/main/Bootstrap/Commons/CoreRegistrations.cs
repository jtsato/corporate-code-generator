using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

namespace Io.Github.Jtsato.Walletservice.Bootstrap.Commons;

public static class CoreRegistrations
{
    public static IServiceCollection AddCore(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<ICreateWalletUseCase, CreateWalletUseCase>();
        services.AddSingleton<IGetWalletByIdUseCase, GetWalletByIdUseCase>();
        services.AddSingleton<IGetWalletPageUseCase, GetWalletPageUseCase>();

        return services;
    }
}
