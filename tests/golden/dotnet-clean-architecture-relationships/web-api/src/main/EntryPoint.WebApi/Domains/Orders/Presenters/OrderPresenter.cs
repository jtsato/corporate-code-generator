using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Commons.Presenters;
using Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Presenters;

internal static class OrderPresenter
{
    private static readonly IReadOnlyList<FilterFieldDefinition> FilterFields =
    [
        new("id", FilterValueKind.Uuid, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
        new("total", FilterValueKind.Decimal, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.GreaterThan, FilterOperator.GreaterThanOrEqual, FilterOperator.LessThan, FilterOperator.LessThanOrEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
        new("status", FilterValueKind.String, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.Contains, FilterOperator.StartsWith, FilterOperator.EndsWith, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
    ];

    private static readonly IReadOnlyList<string> SortFields = ["id", "total", "status"];

    public static CreateOrderCommand ToCommand(CreateOrderRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new CreateOrderCommand
        {
            Id = request.Id,
            Total = request.Total,
            Status = request.Status,
            CustomerId = request.CustomerId,
        };
    }

    public static GetOrderByIdQuery ToQuery(string id)
    {
        return new GetOrderByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static UpdateOrderCommand ToUpdateCommand(string id, UpdateOrderRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new UpdateOrderCommand
        {
            Id = ParseIdentifier(id),
            Total = request.Total,
            Status = request.Status,
            CustomerId = request.CustomerId,
        };
    }

    public static PatchOrderCommand ToPatchCommand(string id, PatchOrderRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new PatchOrderCommand
        {
            Id = ParseIdentifier(id),
            Total = request.Total,
            TotalProvided = request.TotalProvided,
            Status = request.Status,
            StatusProvided = request.StatusProvided,
            CustomerId = request.CustomerId,
            CustomerIdProvided = request.CustomerIdProvided,
        };
    }

    public static DeleteOrderCommand ToDeleteCommand(string id)
    {
        return new DeleteOrderCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static RestoreOrderCommand ToRestoreCommand(string id)
    {
        return new RestoreOrderCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetDeletedOrderByIdQuery ToDeletedByIdQuery(string id)
    {
        return new GetDeletedOrderByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetOrderPageQuery ToPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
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

        return new GetOrderPageQuery
        {
            Page = pageNumber,
            Size = pageSize,
            Filter = expression,
            Sort = orders,
        };
    }

    public static GetOrderPageByCustomerQuery ToPageByCustomerQuery(string id, string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var parent = global::Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Customers.Presenters.CustomerPresenter.ToQuery(id);
        var query = ToPageQuery(page, size, filter, sort);

        return new GetOrderPageByCustomerQuery
        {
            CustomerId = parent.Id,
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static GetDeletedOrderPageQuery ToDeletedPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var query = ToPageQuery(page, size, filter, sort);
        return new GetDeletedOrderPageQuery
        {
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static OrderResponse ToResponse(Order model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new OrderResponse
        {
            Id = model.Id,
            Total = model.Total,
            Status = model.Status,
            CustomerId = model.CustomerId,
        };
    }

    public static OrderPageResponse ToPageResponse(PageResult<Order> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new OrderPageResponse
        {
            Items = [.. result.Items.Select(ToResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static OrderTombstoneResponse ToTombstoneResponse(OrderTombstone model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new OrderTombstoneResponse
        {
            Id = model.Id,
            Total = model.Total,
            Status = model.Status,
            DeletedAt = model.DeletedAt,
        };
    }

    public static OrderTombstonePageResponse ToTombstonePageResponse(PageResult<OrderTombstone> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new OrderTombstonePageResponse
        {
            Items = [.. result.Items.Select(ToTombstoneResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static string ToLocation(Order model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return "/orders/" + InvariantText.Format(model.Id);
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
