using Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Walletservice.Core.Commons.Filters;
using Io.Github.Jtsato.Walletservice.Core.Commons.Paging;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Commands;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Queries;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Presenters;

internal static class WalletPresenter
{
    private static readonly IReadOnlyList<FilterFieldDefinition> FilterFields =
    [
        new("id", FilterValueKind.Uuid, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
        new("balance", FilterValueKind.Decimal, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.GreaterThan, FilterOperator.GreaterThanOrEqual, FilterOperator.LessThan, FilterOperator.LessThanOrEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
    ];

    private static readonly IReadOnlyList<string> SortFields = ["id", "balance"];

    public static CreateWalletCommand ToCommand(CreateWalletRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new CreateWalletCommand
        {
            Id = request.Id,
            Balance = request.Balance,
        };
    }

    public static GetWalletByIdQuery ToQuery(string id)
    {
        return new GetWalletByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static UpdateWalletCommand ToUpdateCommand(string id, UpdateWalletRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new UpdateWalletCommand
        {
            Id = ParseIdentifier(id),
            Balance = request.Balance,
        };
    }

    public static PatchWalletCommand ToPatchCommand(string id, PatchWalletRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new PatchWalletCommand
        {
            Id = ParseIdentifier(id),
            Balance = request.Balance,
            BalanceProvided = request.BalanceProvided,
        };
    }

    public static DeleteWalletCommand ToDeleteCommand(string id)
    {
        return new DeleteWalletCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static RestoreWalletCommand ToRestoreCommand(string id)
    {
        return new RestoreWalletCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetDeletedWalletByIdQuery ToDeletedByIdQuery(string id)
    {
        return new GetDeletedWalletByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetWalletPageQuery ToPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var violations = new List<FieldViolation>();
        var pageNumber = ParseNumber(page, "page", violations);
        var pageSize = ParseNumber(size, "size", violations);
        var expression = FilterParser.Parse(filter, FilterFields, violations);
        var orders = SortParser.Parse(sort, SortFields, violations);

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }

        return new GetWalletPageQuery
        {
            Page = pageNumber,
            Size = pageSize,
            Filter = expression,
            Sort = orders,
        };
    }

    public static GetDeletedWalletPageQuery ToDeletedPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var query = ToPageQuery(page, size, filter, sort);
        return new GetDeletedWalletPageQuery
        {
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static WalletResponse ToResponse(Wallet model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new WalletResponse
        {
            Id = model.Id,
            Balance = model.Balance,
            CreatedAt = model.CreatedAt ?? throw new InvalidOperationException("An audited model must have CreatedAt."),
            UpdatedAt = model.UpdatedAt ?? throw new InvalidOperationException("An audited model must have UpdatedAt."),
        };
    }

    public static WalletPageResponse ToPageResponse(PageResult<Wallet> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new WalletPageResponse
        {
            Items = [.. result.Items.Select(ToResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static WalletTombstoneResponse ToTombstoneResponse(WalletTombstone model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new WalletTombstoneResponse
        {
            Id = model.Id,
            Balance = model.Balance,
            DeletedAt = model.DeletedAt,
        };
    }

    public static WalletTombstonePageResponse ToTombstonePageResponse(PageResult<WalletTombstone> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new WalletTombstonePageResponse
        {
            Items = [.. result.Items.Select(ToTombstoneResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static string ToLocation(Wallet model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return "/wallets/" + InvariantText.Format(model.Id);
    }

    private static Guid ParseIdentifier(string id)
    {
        if (!InvariantText.TryParse(id, out Guid value))
        {
            throw new ValidationException([new FieldViolation("id", "common.error.invalid-value", "Invalid value.")]);
        }

        return value;
    }

    private static int? ParseNumber(string? text, string field, List<FieldViolation> violations)
    {
        if (text is null)
        {
            return null;
        }

        if (!InvariantText.TryParse(text, out int value))
        {
            violations.Add(new FieldViolation(field, "common.error.invalid-value", "Invalid value."));

            return null;
        }

        return value;
    }
}
