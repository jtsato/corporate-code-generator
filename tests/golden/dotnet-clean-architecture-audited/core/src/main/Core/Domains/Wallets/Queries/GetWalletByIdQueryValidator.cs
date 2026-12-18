using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;

internal static class GetWalletByIdQueryValidator
{
    public static void Validate(GetWalletByIdQuery query)
    {
        ArgumentNullException.ThrowIfNull(query);

        var violations = new List<FieldViolation>();

        if (query.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
