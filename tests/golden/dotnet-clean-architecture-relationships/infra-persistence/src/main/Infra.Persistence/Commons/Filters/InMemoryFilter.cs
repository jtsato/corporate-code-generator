using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Filters;

public static class InMemoryFilter
{
    public static bool Matches(FilterCondition condition, object? actual)
    {
        ArgumentNullException.ThrowIfNull(condition);
        RequireOperands(condition);

        return condition.Operator switch
        {
            FilterOperator.IsNull => actual is null,
            FilterOperator.IsNotNull => actual is not null,
            _ => actual is not null && MatchesPresent(condition, actual),
        };
    }

    private static void RequireOperands(FilterCondition condition)
    {
        var valid = condition.Operator switch
        {
            FilterOperator.IsNull or FilterOperator.IsNotNull => condition.Values.Count == 0,
            FilterOperator.In => condition.Values.Count > 0,
            _ => condition.Values.Count == 1,
        };

        if (!valid)
        {
            throw new InvalidOperationException("The filter has the wrong number of values.");
        }
    }

    private static bool MatchesPresent(FilterCondition condition, object actual)
    {
        var first = condition.Values[0];

        return condition.Operator switch
        {
            FilterOperator.Equal => actual.Equals(first),
            FilterOperator.NotEqual => !actual.Equals(first),
            FilterOperator.In => condition.Values.Any(value => actual.Equals(value)),
            FilterOperator.GreaterThan => Compare(actual, first) > 0,
            FilterOperator.GreaterThanOrEqual => Compare(actual, first) >= 0,
            FilterOperator.LessThan => Compare(actual, first) < 0,
            FilterOperator.LessThanOrEqual => Compare(actual, first) <= 0,
            FilterOperator.Contains => TextOf(actual).Contains(TextOf(first), StringComparison.Ordinal),
            FilterOperator.StartsWith => TextOf(actual).StartsWith(TextOf(first), StringComparison.Ordinal),
            FilterOperator.EndsWith => TextOf(actual).EndsWith(TextOf(first), StringComparison.Ordinal),
            _ => throw new InvalidOperationException("The filter operator is not supported."),
        };
    }

    private static int Compare(object actual, object expected)
    {
        if (actual is string || actual is not IComparable comparable || actual.GetType() != expected.GetType())
        {
            throw new InvalidOperationException("The values cannot be ordered.");
        }

        return comparable.CompareTo(expected);
    }

    private static string TextOf(object value)
    {
        return value as string ?? throw new InvalidOperationException("The filter operator needs text.");
    }
}
