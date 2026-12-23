using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

internal static class GetCustomerByIdQueryValidator
{
    public static void Validate(GetCustomerByIdQuery query)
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
