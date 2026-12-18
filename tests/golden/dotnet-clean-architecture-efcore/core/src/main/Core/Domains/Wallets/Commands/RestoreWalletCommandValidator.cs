using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;

internal static class RestoreWalletCommandValidator
{
    public static void Validate(RestoreWalletCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
