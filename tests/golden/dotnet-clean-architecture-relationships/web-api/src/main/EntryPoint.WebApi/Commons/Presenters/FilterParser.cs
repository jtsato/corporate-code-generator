using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;

internal static class FilterParser
{
    private static readonly Dictionary<string, FilterOperator> Aliases = new(StringComparer.Ordinal)
    {
        ["eq"] = FilterOperator.Equal,
        ["ne"] = FilterOperator.NotEqual,
        ["gt"] = FilterOperator.GreaterThan,
        ["gte"] = FilterOperator.GreaterThanOrEqual,
        ["lt"] = FilterOperator.LessThan,
        ["lte"] = FilterOperator.LessThanOrEqual,
        ["contains"] = FilterOperator.Contains,
        ["starts"] = FilterOperator.StartsWith,
        ["ends"] = FilterOperator.EndsWith,
        ["in"] = FilterOperator.In,
        ["isnull"] = FilterOperator.IsNull,
        ["notnull"] = FilterOperator.IsNotNull,
    };

    public static FilterExpression Parse(
        IReadOnlyList<string>? filters,
        IReadOnlyList<FilterFieldDefinition> fields,
        List<FieldViolation> violations)
    {
        ArgumentNullException.ThrowIfNull(fields);
        ArgumentNullException.ThrowIfNull(violations);

        IReadOnlyList<string> entries = filters ?? [];
        var conditions = new List<FilterCondition>();

        for (var index = 0; index < entries.Count; index++)
        {
            var condition = ParseOne(entries[index], fields, index, violations);

            if (condition is not null)
            {
                conditions.Add(condition);
            }
        }

        return new FilterExpression(conditions);
    }

    private static FilterCondition? ParseOne(string? filter, IReadOnlyList<FilterFieldDefinition> fields, int index, List<FieldViolation> violations)
    {
        var firstColon = filter?.IndexOf(':') ?? -1;

        if (filter is null || firstColon <= 0)
        {
            return Reject(violations, index, "common.rest.filter.format.invalid", "Filter format is invalid.");
        }

        var rest = filter[(firstColon + 1)..];
        var secondColon = rest.IndexOf(':');
        var operatorText = secondColon < 0 ? rest : rest[..secondColon];
        var valueText = secondColon < 0 ? null : rest[(secondColon + 1)..];

        if (operatorText.Length == 0)
        {
            return Reject(violations, index, "common.rest.filter.format.invalid", "Filter format is invalid.");
        }

        var name = filter[..firstColon];
        var field = fields.FirstOrDefault(candidate => string.Equals(candidate.Name, name, StringComparison.Ordinal));

        if (field is null)
        {
            return Reject(violations, index, "common.rest.filter.field.unsupported", "Unsupported filter field.");
        }

        if (!Aliases.TryGetValue(operatorText, out var filterOperator))
        {
            return Reject(violations, index, "common.rest.filter.operator.unsupported", "Unsupported filter operator.");
        }

        if (!field.Operators.Contains(filterOperator))
        {
            return Reject(violations, index, "common.rest.filter.operator.not-allowed", "Filter operator is not allowed for this field.");
        }

        if (filterOperator is FilterOperator.IsNull or FilterOperator.IsNotNull)
        {
            return valueText is null
                ? new FilterCondition(field.Name, filterOperator, [])
                : Reject(violations, index, "common.rest.filter.value.not-allowed", "Filter value is not allowed for this operator.");
        }

        if (valueText is null)
        {
            return Reject(violations, index, "common.rest.filter.value.required", "Filter value is required.");
        }

        string[] texts = filterOperator == FilterOperator.In ? valueText.Split(',') : [valueText];
        var values = new List<object>();

        foreach (var text in texts)
        {
            var value = ParseValue(field.Kind, text);

            if (value is null)
            {
                return Reject(violations, index, "common.rest.filter.value.invalid", "Filter value is invalid.");
            }

            values.Add(value);
        }

        return new FilterCondition(field.Name, filterOperator, values);
    }

    private static object? ParseValue(FilterValueKind kind, string text) => kind switch
    {
        FilterValueKind.String => text.Length > 0 ? text : null,
        FilterValueKind.Boolean => text switch { "true" => true, "false" => false, _ => null },
        FilterValueKind.Int32 => Parsed(InvariantText.TryParse(text, out int integer), integer),
        FilterValueKind.Int64 => Parsed(InvariantText.TryParse(text, out long number), number),
        FilterValueKind.Decimal => Parsed(InvariantText.TryParse(text, out decimal amount), amount),
        FilterValueKind.Uuid => Parsed(InvariantText.TryParse(text, out Guid identifier), identifier),
        FilterValueKind.Date => Parsed(InvariantText.TryParse(text, out DateOnly date), date),
        FilterValueKind.DateTime => Parsed(InvariantText.TryParse(text, out DateTimeOffset instant), instant),
        _ => throw new ArgumentOutOfRangeException(nameof(kind)),
    };

    private static object? Parsed<T>(bool parsed, T value)
        where T : notnull
    {
        return parsed ? value : null;
    }

    private static FilterCondition? Reject(List<FieldViolation> violations, int index, string messageKey, string defaultMessage)
    {
        violations.Add(new FieldViolation($"filter[{index}]", messageKey, defaultMessage));

        return null;
    }
}
