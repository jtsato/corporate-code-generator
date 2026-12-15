using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Gateways;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;

public sealed class GetWalletByIdUseCase : IGetWalletByIdUseCase
{
    private readonly IGetWalletByIdGateway gateway;

    public GetWalletByIdUseCase(IGetWalletByIdGateway gateway)
    {
        this.gateway = gateway;
    }

    public async Task<Wallet> ExecuteAsync(GetWalletByIdQuery query, CancellationToken cancellationToken)
    {
        GetWalletByIdQueryValidator.Validate(query);

        var entity = await gateway.ExecuteAsync(query.Id!.Value, cancellationToken);

        return entity ?? throw new NotFoundException("wallet.not-found", "Wallet was not found.");
    }
}
