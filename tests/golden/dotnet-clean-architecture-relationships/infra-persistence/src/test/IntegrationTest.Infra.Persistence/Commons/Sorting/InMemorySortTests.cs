using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Sorting;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Commons.Sorting;

public sealed class InMemorySortTests
{
    [Fact]
    public void OrdersEveryKindOfValueAscendingAndReversesThemDescending()
    {
        (object Smaller, object Larger)[] pairs =
        [
            (1, 2),
            (1L, 2L),
            (1.5m, 2m),
            (false, true),
            (new DateOnly(2025, 1, 1), new DateOnly(2025, 1, 2)),
            (new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero), new DateTimeOffset(2025, 1, 1, 0, 0, 1, TimeSpan.Zero)),
            (new Guid("00000000-0000-4000-8000-000000000001"), new Guid("00000000-0000-4000-8000-000000000002")),
            ("a", "b"),
        ];

        foreach (var (smaller, larger) in pairs)
        {
            Assert.True(InMemorySort.Compare(smaller, larger, SortDirection.Ascending) < 0, smaller.ToString());
            Assert.True(InMemorySort.Compare(larger, smaller, SortDirection.Ascending) > 0, smaller.ToString());
            Assert.True(InMemorySort.Compare(smaller, larger, SortDirection.Descending) > 0, smaller.ToString());
            Assert.True(InMemorySort.Compare(larger, smaller, SortDirection.Descending) < 0, smaller.ToString());
        }
    }

    [Fact]
    public void PlacesAnAbsentValueAfterEveryPresentValueInBothDirections()
    {
        foreach (var direction in Enum.GetValues<SortDirection>())
        {
            Assert.True(InMemorySort.Compare(null, 1, direction) > 0, direction.ToString());
            Assert.True(InMemorySort.Compare(1, null, direction) < 0, direction.ToString());
            Assert.Equal(0, InMemorySort.Compare(null, null, direction));
        }
    }

    [Fact]
    public void ComparesTextOrdinallyAndCaseSensitively()
    {
        Assert.True(InMemorySort.Compare("B", "a", SortDirection.Ascending) < 0);
        Assert.True(InMemorySort.Compare("a", "B", SortDirection.Descending) < 0);
        Assert.NotEqual(0, InMemorySort.Compare("a", "A", SortDirection.Ascending));
        Assert.Equal(0, InMemorySort.Compare("a", "a", SortDirection.Ascending));
    }

    [Fact]
    public void TreatsEqualValuesAsEqualInBothDirections()
    {
        foreach (var direction in Enum.GetValues<SortDirection>())
        {
            Assert.Equal(0, InMemorySort.Compare(1.50m, 1.5m, direction));
            Assert.Equal(0, InMemorySort.Compare(
                new DateTimeOffset(2025, 1, 1, 2, 0, 0, TimeSpan.FromHours(2)),
                new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero),
                direction));
        }
    }

    [Fact]
    public void ReturnsOnlyTheSignOfTheComparison()
    {
        Assert.Equal(-1, InMemorySort.Compare("a", "z", SortDirection.Ascending));
        Assert.Equal(1, InMemorySort.Compare("a", "z", SortDirection.Descending));
        Assert.Equal(-1, InMemorySort.Compare(1, 100, SortDirection.Ascending));
    }

    [Fact]
    public void RejectsValuesOfDifferentTypes()
    {
        Assert.Throws<InvalidOperationException>(() => InMemorySort.Compare(1, 1L, SortDirection.Ascending));
        Assert.Throws<InvalidOperationException>(() => InMemorySort.Compare("1", 1, SortDirection.Descending));
    }

    [Fact]
    public void RejectsValuesThatCannotBeOrdered()
    {
        Assert.Throws<InvalidOperationException>(() => InMemorySort.Compare(new object(), new object(), SortDirection.Ascending));
    }
}
