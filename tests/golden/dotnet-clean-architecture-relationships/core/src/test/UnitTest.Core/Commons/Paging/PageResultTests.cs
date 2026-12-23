using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Commons.Paging;

public sealed class PageResultTests
{
    [Fact]
    public void KeepsItsValues()
    {
        IReadOnlyList<string> items = ["first", "second"];

        var result = new PageResult<string>(items, 2, 5, 12);

        Assert.Same(items, result.Items);
        Assert.Equal(2, result.Page);
        Assert.Equal(5, result.Size);
        Assert.Equal(12L, result.TotalItems);
    }

    [Fact]
    public void ComputesTheTotalPagesAsACeiling()
    {
        Assert.Equal(0L, new PageResult<string>([], 0, 20, 0).TotalPages);
        Assert.Equal(1L, new PageResult<string>(["a"], 0, 20, 1).TotalPages);
        Assert.Equal(1L, new PageResult<string>(["a"], 0, 20, 20).TotalPages);
        Assert.Equal(2L, new PageResult<string>(["a"], 0, 20, 21).TotalPages);
        Assert.Equal(long.MaxValue / 2 + 1, new PageResult<string>([], 0, 2, long.MaxValue).TotalPages);
    }

    [Fact]
    public void RejectsValuesThatBreakItsInvariants()
    {
        Assert.Throws<ArgumentNullException>(() => new PageResult<string>(null!, 0, 20, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new PageResult<string>([], -1, 20, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new PageResult<string>([], 0, 0, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new PageResult<string>([], 0, 20, -1));
        Assert.Throws<ArgumentOutOfRangeException>(() => new PageResult<string>(["a", "b"], 0, 1, 2));
    }
}
