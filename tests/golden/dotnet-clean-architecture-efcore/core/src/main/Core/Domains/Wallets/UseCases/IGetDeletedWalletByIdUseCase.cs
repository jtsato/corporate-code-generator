using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public interface IGetDeletedWalletByIdUseCase
{
    Task<WalletTombstone> ExecuteAsync(GetDeletedWalletByIdQuery query, CancellationToken cancellationToken);
}
