namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;

public sealed record FilterExpression(IReadOnlyList<FilterCondition> Conditions)
{
    public static FilterExpression Empty { get; } = new([]);
}
