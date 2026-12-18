namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;

public interface IRestoreWalletGateway
{
    Task<bool> ExecuteAsync(Guid id, CancellationToken cancellationToken);
}
