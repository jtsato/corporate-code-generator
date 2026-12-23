using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Queries;

internal static class GetCustomerPageQueryValidator
{
    private static readonly HashSet<string> FilterFields = new(["id", "name", "email"], StringComparer.Ordinal);

    private static readonly HashSet<string> SortFields = new(["id", "name", "email"], StringComparer.Ordinal);

    public static void Validate(GetCustomerPageQuery query)
    {
        ArgumentNullException.ThrowIfNull(query);

        var violations = new List<FieldViolation>(PageRequest.Violations(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize));
        var conditions = (query.Filter ?? FilterExpression.Empty).Conditions;

        for (var index = 0; index < conditions.Count; index++)
        {
            if (!FilterFields.Contains(conditions[index].Field))
            {
                violations.Add(new FieldViolation($"filter[{index}]", "common.filter.field.unsupported", "Unsupported filter field."));
            }
        }

        var orders = query.Sort ?? [];

        for (var index = 0; index < orders.Count; index++)
        {
            if (!SortFields.Contains(orders[index].Field))
            {
                violations.Add(new FieldViolation($"sort[{index}]", "common.sort.field.unsupported", "Unsupported sort field."));
            }
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
