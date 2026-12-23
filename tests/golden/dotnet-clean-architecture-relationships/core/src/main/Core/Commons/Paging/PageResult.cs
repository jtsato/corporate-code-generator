namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;

public sealed record PageResult<T>
{
    public PageResult(IReadOnlyList<T> items, int page, int size, long totalItems)
    {
        ArgumentNullException.ThrowIfNull(items);
        ArgumentOutOfRangeException.ThrowIfNegative(page);
        ArgumentOutOfRangeException.ThrowIfLessThan(size, 1);
        ArgumentOutOfRangeException.ThrowIfNegative(totalItems);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(items.Count, size);

        Items = items;
        Page = page;
        Size = size;
        TotalItems = totalItems;
    }

    public IReadOnlyList<T> Items { get; }

    public int Page { get; }

    public int Size { get; }

    public long TotalItems { get; }

    public long TotalPages => TotalItems / Size + (TotalItems % Size == 0 ? 0 : 1);
}
