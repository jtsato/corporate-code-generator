using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Paging;

namespace Io.Example.Diamond.Core.Domains.Customers.Queries;

internal static class GetCustomerPageByRegionQueryValidator
{
    // Paging is checked before the parent is read; the page use case checks the filter and the sort.
    public static void Validate(GetCustomerPageByRegionQuery query)
    {
        ArgumentNullException.ThrowIfNull(query);

        var violations = new List<FieldViolation>();

        if (query.RegionId is null)
        {
            violations.Add(new FieldViolation("regionId", "common.identifier.required", "Identifier is required."));
        }

        violations.AddRange(PageRequest.Violations(query.Page ?? PageRequest.DefaultPage, query.Size ?? PageRequest.DefaultSize));

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
