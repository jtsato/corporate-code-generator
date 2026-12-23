using Io.Example.Diamond.Core.Commons.Filters;

namespace Io.Example.Diamond.EntryPoint.WebApi.Commons.Presenters;

internal sealed record FilterFieldDefinition(string Name, FilterValueKind Kind, IReadOnlyList<FilterOperator> Operators);
