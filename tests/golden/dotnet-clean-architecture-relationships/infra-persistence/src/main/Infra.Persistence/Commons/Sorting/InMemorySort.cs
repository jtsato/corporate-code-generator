using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Sorting;

public static class InMemorySort
{
    /// <summary>
    /// Compares two values for a sort. An absent value goes after every present value in both directions.
    /// Text is compared ordinally; every other value uses its own order.
    /// </summary>
    public static int Compare(object? left, object? right, SortDirection direction)
    {
        if (left is null || right is null)
        {
            return (left is null ? 1 : 0) - (right is null ? 1 : 0);
        }

        var result = CompareValues(left, right);

        return direction == SortDirection.Descending ? -result : result;
    }

    private static int CompareValues(object left, object right)
    {
        if (left.GetType() != right.GetType())
        {
            throw new InvalidOperationException("The values cannot be ordered.");
        }

        if (left is string text)
        {
            return Math.Sign(string.CompareOrdinal(text, (string)right));
        }

        return left is IComparable comparable
            ? Math.Sign(comparable.CompareTo(right))
            : throw new InvalidOperationException("The values cannot be ordered.");
    }
}
