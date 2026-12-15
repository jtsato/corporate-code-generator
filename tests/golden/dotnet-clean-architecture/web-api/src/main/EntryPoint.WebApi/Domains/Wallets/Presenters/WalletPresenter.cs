using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Presenters;

internal static class WalletPresenter
{
    public static CreateWalletCommand ToCommand(CreateWalletRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new CreateWalletCommand
        {
            Id = request.Id,
            Balance = request.Balance,
        };
    }

    public static GetWalletByIdQuery ToQuery(string id)
    {
        if (!InvariantText.TryParse(id, out Guid value))
        {
            throw new ValidationException([new FieldViolation("id", "common.error.invalid-value", "Invalid value.")]);
        }

        return new GetWalletByIdQuery
        {
            Id = value,
        };
    }

    public static WalletResponse ToResponse(Wallet model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new WalletResponse
        {
            Id = model.Id,
            Balance = model.Balance,
        };
    }

    public static string ToLocation(Wallet model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return "/wallets/" + InvariantText.Format(model.Id);
    }
}
