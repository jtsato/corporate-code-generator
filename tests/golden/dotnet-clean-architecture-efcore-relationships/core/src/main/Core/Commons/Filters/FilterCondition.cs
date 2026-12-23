namespace Io.Example.Diamond.Core.Commons.Filters;

public sealed record FilterCondition(string Field, FilterOperator Operator, IReadOnlyList<object> Values);
