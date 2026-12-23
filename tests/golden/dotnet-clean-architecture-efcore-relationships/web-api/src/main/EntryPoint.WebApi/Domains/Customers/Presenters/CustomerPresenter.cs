using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Customers.Commands;
using Io.Example.Diamond.Core.Domains.Customers.Models;
using Io.Example.Diamond.Core.Domains.Customers.Queries;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Presenters;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Presenters;

internal static class CustomerPresenter
{
    private static readonly IReadOnlyList<FilterFieldDefinition> FilterFields =
    [
        new("id", FilterValueKind.Uuid, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
        new("name", FilterValueKind.String, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.Contains, FilterOperator.StartsWith, FilterOperator.EndsWith, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
    ];

    private static readonly IReadOnlyList<string> SortFields = ["id", "name"];

    public static CreateCustomerCommand ToCommand(CreateCustomerRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new CreateCustomerCommand
        {
            Id = request.Id,
            Name = request.Name,
            RegionId = request.RegionId,
        };
    }

    public static GetCustomerByIdQuery ToQuery(string id)
    {
        return new GetCustomerByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static UpdateCustomerCommand ToUpdateCommand(string id, UpdateCustomerRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new UpdateCustomerCommand
        {
            Id = ParseIdentifier(id),
            Name = request.Name,
            RegionId = request.RegionId,
        };
    }

    public static PatchCustomerCommand ToPatchCommand(string id, PatchCustomerRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new PatchCustomerCommand
        {
            Id = ParseIdentifier(id),
            Name = request.Name,
            NameProvided = request.NameProvided,
            RegionId = request.RegionId,
            RegionIdProvided = request.RegionIdProvided,
        };
    }

    public static DeleteCustomerCommand ToDeleteCommand(string id)
    {
        return new DeleteCustomerCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static RestoreCustomerCommand ToRestoreCommand(string id)
    {
        return new RestoreCustomerCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetDeletedCustomerByIdQuery ToDeletedByIdQuery(string id)
    {
        return new GetDeletedCustomerByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetCustomerPageQuery ToPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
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

        return new GetCustomerPageQuery
        {
            Page = pageNumber,
            Size = pageSize,
            Filter = expression,
            Sort = orders,
        };
    }

    public static GetCustomerPageByRegionQuery ToPageByRegionQuery(string id, string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var parent = global::Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Presenters.RegionPresenter.ToQuery(id);
        var query = ToPageQuery(page, size, filter, sort);

        return new GetCustomerPageByRegionQuery
        {
            RegionId = parent.Id,
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static GetDeletedCustomerPageQuery ToDeletedPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var query = ToPageQuery(page, size, filter, sort);
        return new GetDeletedCustomerPageQuery
        {
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static CustomerResponse ToResponse(Customer model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new CustomerResponse
        {
            Id = model.Id,
            Name = model.Name,
            RegionId = model.RegionId,
            CreatedAt = model.CreatedAt ?? throw new InvalidOperationException("An audited model must have CreatedAt."),
            UpdatedAt = model.UpdatedAt ?? throw new InvalidOperationException("An audited model must have UpdatedAt."),
        };
    }

    public static CustomerPageResponse ToPageResponse(PageResult<Customer> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new CustomerPageResponse
        {
            Items = [.. result.Items.Select(ToResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static CustomerTombstoneResponse ToTombstoneResponse(CustomerTombstone model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new CustomerTombstoneResponse
        {
            Id = model.Id,
            Name = model.Name,
            DeletedAt = model.DeletedAt,
        };
    }

    public static CustomerTombstonePageResponse ToTombstonePageResponse(PageResult<CustomerTombstone> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new CustomerTombstonePageResponse
        {
            Items = [.. result.Items.Select(ToTombstoneResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static string ToLocation(Customer model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return "/customers/" + InvariantText.Format(model.Id);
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
