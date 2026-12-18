namespace Io.Github.Jtsato.Walletservice.Core.Commons.Filters;

public sealed record FilterCondition(string Field, FilterOperator Operator, IReadOnlyList<object> Values);
