using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;

internal static class SortParser
{
    private static readonly Dictionary<string, SortDirection> Directions = new(StringComparer.Ordinal)
    {
        ["asc"] = SortDirection.Ascending,
        ["desc"] = SortDirection.Descending,
    };

    public static IReadOnlyList<SortOrder> Parse(
        IReadOnlyList<string>? sort,
        IReadOnlyList<string> fields,
        List<FieldViolation> violations)
    {
        ArgumentNullException.ThrowIfNull(fields);
        ArgumentNullException.ThrowIfNull(violations);

        IReadOnlyList<string> entries = sort ?? [];
        var orders = new List<SortOrder>();

        for (var index = 0; index < entries.Count; index++)
        {
            var order = ParseOne(entries[index], fields, index, violations);

            if (order is not null)
            {
                orders.Add(order);
            }
        }

        return orders;
    }

    private static SortOrder? ParseOne(string? entry, IReadOnlyList<string> fields, int index, List<FieldViolation> violations)
    {
        var segments = entry?.Split(':');

        if (segments is not { Length: 2 } || segments[0].Length == 0 || segments[1].Length == 0)
        {
            return Reject(violations, index, "common.rest.sort.format.invalid", "Sort format is invalid.");
        }

        if (!fields.Contains(segments[0], StringComparer.Ordinal))
        {
            return Reject(violations, index, "common.rest.sort.field.unsupported", "Unsupported sort field.");
        }

        if (!Directions.TryGetValue(segments[1], out var direction))
        {
            return Reject(violations, index, "common.rest.sort.direction.unsupported", "Unsupported sort direction.");
        }

        return new SortOrder(segments[0], direction);
    }

    private static SortOrder? Reject(List<FieldViolation> violations, int index, string messageKey, string defaultMessage)
    {
        violations.Add(new FieldViolation($"sort[{index}]", messageKey, defaultMessage));

        return null;
    }
}
