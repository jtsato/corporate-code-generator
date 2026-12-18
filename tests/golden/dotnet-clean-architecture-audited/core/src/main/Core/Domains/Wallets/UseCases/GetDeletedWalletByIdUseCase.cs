using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class GetDeletedWalletByIdUseCase : IGetDeletedWalletByIdUseCase
{
    private readonly IGetDeletedWalletByIdGateway gateway;

    public GetDeletedWalletByIdUseCase(IGetDeletedWalletByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<WalletTombstone> ExecuteAsync(GetDeletedWalletByIdQuery query, CancellationToken cancellationToken)
    {
        GetDeletedWalletByIdQueryValidator.Validate(query);

        var tombstone = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);
        return tombstone ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
    }
}
