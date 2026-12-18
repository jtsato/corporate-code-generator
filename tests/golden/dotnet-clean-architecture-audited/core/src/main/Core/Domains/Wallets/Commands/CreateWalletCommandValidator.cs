using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

internal static class CreateWalletCommandValidator
{
    public static void Validate(CreateWalletCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (command.Balance is null)
        {
            violations.Add(new FieldViolation("balance", "wallet.balance.required", "Balance is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
