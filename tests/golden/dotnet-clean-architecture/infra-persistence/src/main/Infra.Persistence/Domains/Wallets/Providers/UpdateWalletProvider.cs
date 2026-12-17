using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Providers;

public sealed class UpdateWalletProvider : IUpdateWalletGateway
{
    private readonly WalletRepository repository;

    public UpdateWalletProvider(WalletRepository repository)
    {
        this.repository = repository;
    }

    public async Task<Wallet?> ExecuteAsync(Wallet entity, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(entity);

        var replaced = await repository.ReplaceAsync(WalletMapper.ToEntity(entity), cancellationToken);

        return replaced is null ? null : WalletMapper.ToModel(replaced);
    }
}
