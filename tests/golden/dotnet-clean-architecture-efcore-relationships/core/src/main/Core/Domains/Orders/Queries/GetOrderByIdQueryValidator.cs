using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Orders.Queries;

internal static class GetOrderByIdQueryValidator
{
    public static void Validate(GetOrderByIdQuery query)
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
