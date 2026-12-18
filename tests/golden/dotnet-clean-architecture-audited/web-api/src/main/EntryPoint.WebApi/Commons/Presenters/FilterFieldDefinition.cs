using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters;

internal sealed record FilterFieldDefinition(string Name, FilterValueKind Kind, IReadOnlyList<FilterOperator> Operators);
