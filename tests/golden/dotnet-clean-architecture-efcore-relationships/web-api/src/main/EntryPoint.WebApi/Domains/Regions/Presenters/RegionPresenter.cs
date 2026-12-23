using Io.Example.Diamond.Core.Commons.Exceptions;
using Io.Example.Diamond.Core.Commons.Filters;
using Io.Example.Diamond.Core.Commons.Paging;
using Io.Example.Diamond.Core.Domains.Regions.Commands;
using Io.Example.Diamond.Core.Domains.Regions.Models;
using Io.Example.Diamond.Core.Domains.Regions.Queries;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Presenters;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Presenters;

internal static class RegionPresenter
{
    private static readonly IReadOnlyList<FilterFieldDefinition> FilterFields =
    [
        new("id", FilterValueKind.Uuid, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
        new("name", FilterValueKind.String, [FilterOperator.Equal, FilterOperator.NotEqual, FilterOperator.Contains, FilterOperator.StartsWith, FilterOperator.EndsWith, FilterOperator.In, FilterOperator.IsNull, FilterOperator.IsNotNull]),
    ];

    private static readonly IReadOnlyList<string> SortFields = ["id", "name"];

    public static CreateRegionCommand ToCommand(CreateRegionRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new CreateRegionCommand
        {
            Id = request.Id,
            Name = request.Name,
        };
    }

    public static GetRegionByIdQuery ToQuery(string id)
    {
        return new GetRegionByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static UpdateRegionCommand ToUpdateCommand(string id, UpdateRegionRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new UpdateRegionCommand
        {
            Id = ParseIdentifier(id),
            Name = request.Name,
        };
    }

    public static PatchRegionCommand ToPatchCommand(string id, PatchRegionRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        return new PatchRegionCommand
        {
            Id = ParseIdentifier(id),
            Name = request.Name,
            NameProvided = request.NameProvided,
        };
    }

    public static DeleteRegionCommand ToDeleteCommand(string id)
    {
        return new DeleteRegionCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static RestoreRegionCommand ToRestoreCommand(string id)
    {
        return new RestoreRegionCommand
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetDeletedRegionByIdQuery ToDeletedByIdQuery(string id)
    {
        return new GetDeletedRegionByIdQuery
        {
            Id = ParseIdentifier(id),
        };
    }

    public static GetRegionPageQuery ToPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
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

        return new GetRegionPageQuery
        {
            Page = pageNumber,
            Size = pageSize,
            Filter = expression,
            Sort = orders,
        };
    }

    public static GetDeletedRegionPageQuery ToDeletedPageQuery(string? page, string? size, IReadOnlyList<string>? filter, IReadOnlyList<string>? sort)
    {
        var query = ToPageQuery(page, size, filter, sort);
        return new GetDeletedRegionPageQuery
        {
            Page = query.Page,
            Size = query.Size,
            Filter = query.Filter,
            Sort = query.Sort,
        };
    }

    public static RegionResponse ToResponse(Region model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new RegionResponse
        {
            Id = model.Id,
            Name = model.Name,
        };
    }

    public static RegionPageResponse ToPageResponse(PageResult<Region> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new RegionPageResponse
        {
            Items = [.. result.Items.Select(ToResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static RegionTombstoneResponse ToTombstoneResponse(RegionTombstone model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return new RegionTombstoneResponse
        {
            Id = model.Id,
            Name = model.Name,
            DeletedAt = model.DeletedAt,
        };
    }

    public static RegionTombstonePageResponse ToTombstonePageResponse(PageResult<RegionTombstone> result)
    {
        ArgumentNullException.ThrowIfNull(result);

        return new RegionTombstonePageResponse
        {
            Items = [.. result.Items.Select(ToTombstoneResponse)],
            Page = result.Page,
            Size = result.Size,
            TotalItems = result.TotalItems,
            TotalPages = result.TotalPages,
        };
    }

    public static string ToLocation(Region model)
    {
        ArgumentNullException.ThrowIfNull(model);

        return "/regions/" + InvariantText.Format(model.Id);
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
