using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

public sealed record PageRequest
{
    public const int DefaultPage = 0;

    public const int DefaultSize = 20;

    public const int MaxSize = 100;

    public PageRequest(int page, int size, IReadOnlyList<SortOrder>? sort = null)
    {
        var violations = Violations(page, size);

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }

        Page = page;
        Size = size;
        Sort = [.. sort ?? []];

        if (Sort.Any(order => order is null))
        {
            throw new ArgumentException("The sort must not contain a null order.", nameof(sort));
        }
    }

    public int Page { get; }

    public int Size { get; }

    public IReadOnlyList<SortOrder> Sort { get; }

    public long Offset => (long)Page * Size;

    public static IReadOnlyList<FieldViolation> Violations(int page, int size)
    {
        var violations = new List<FieldViolation>();

        if (page < 0)
        {
            violations.Add(new FieldViolation("page", "common.paging.page.invalid", "Page index must be greater than or equal to zero."));
        }

        if (size < 1)
        {
            violations.Add(new FieldViolation("size", "common.paging.size.invalid", "Page size must be greater than zero."));
        }
        else if (size > MaxSize)
        {
            violations.Add(new FieldViolation("size", "common.paging.size.too-large", "Page size must be less than or equal to 100."));
        }

        return violations;
    }
}
