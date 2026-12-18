using Io.Github.Jtsato.Walletservice.Core.Commons.Time;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

namespace Io.Github.Jtsato.Walletservice.Bootstrap.Commons;

public static class CoreRegistrations
{
    public static IServiceCollection AddCore(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<TimeProvider>(TimeProvider.System);
        services.AddSingleton<IClock, TimeProviderClock>();
        services.AddScoped<ICreateWalletUseCase, CreateWalletUseCase>();
        services.AddScoped<IGetWalletByIdUseCase, GetWalletByIdUseCase>();
        services.AddScoped<IGetWalletPageUseCase, GetWalletPageUseCase>();
        services.AddScoped<IUpdateWalletUseCase, UpdateWalletUseCase>();
        services.AddScoped<IPatchWalletUseCase, PatchWalletUseCase>();
        services.AddScoped<IDeleteWalletUseCase, DeleteWalletUseCase>();
        services.AddScoped<IRestoreWalletUseCase, RestoreWalletUseCase>();
        services.AddScoped<IGetDeletedWalletByIdUseCase, GetDeletedWalletByIdUseCase>();
        services.AddScoped<IGetDeletedWalletPageUseCase, GetDeletedWalletPageUseCase>();
        return services;
    }
}
