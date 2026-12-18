namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface IDeleteWalletGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
