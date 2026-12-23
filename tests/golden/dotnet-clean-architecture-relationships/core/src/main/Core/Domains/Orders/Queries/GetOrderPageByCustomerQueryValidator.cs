using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

internal static class GetOrderPageByCustomerQueryValidator
{
    // Paging is checked before the parent is read; the page use case checks the filter and the sort.
    public static void Validate(GetOrderPageByCustomerQuery query)
    {
        ArgumentNullException.ThrowIfNull(query);

        var violations = new List<FieldViolation>();

        if (query.CustomerId is null)
        {
            violations.Add(new FieldViolation("customerId", "common.identifier.required", "Identifier is required."));
        }

        violations.AddRange(PageRequest.Violations(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize));

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
