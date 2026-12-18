using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class CreateWalletProvider : ICreateWalletGateway
{
    private readonly WalletRepository repository;

    public CreateWalletProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Wallet> ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        var saved = await repository.AddAsync(WalletMapper.ToEntity(entity), cancellationToken);

        return WalletMapper.ToModel(saved);
    }
}
