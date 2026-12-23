using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;

internal sealed record FilterFieldDefinition(string Name, FilterValueKind Kind, IReadOnlyList<FilterOperator> Operators);
