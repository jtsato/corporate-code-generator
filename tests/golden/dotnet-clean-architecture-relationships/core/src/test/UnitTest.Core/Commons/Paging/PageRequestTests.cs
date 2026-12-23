using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.UnitTest.Core.Commons.Paging;

public sealed class PageRequestTests
{
    [Fact]
    public void KeepsAValidPageAndComputesItsOffsetWithoutOverflow()
    {
        var request = new PageRequest(3, 25);
        var last = new PageRequest(int.MaxValue, PageRequest.MaxSize);

        Assert.Equal(3, request.Page);
        Assert.Equal(25, request.Size);
        Assert.Equal(75L, request.Offset);
        Assert.Empty(request.Sort);
        Assert.Equal((long)int.MaxValue * PageRequest.MaxSize, last.Offset);
        Assert.Equal(0, PageRequest.DefaultPage);
        Assert.Equal(20, PageRequest.DefaultSize);
        Assert.Equal(100, PageRequest.MaxSize);
    }

    [Fact]
    public void KeepsTheSortInOrderAndCopiesIt()
    {
        var orders = new List<SortOrder> { new("balance", SortDirection.Descending), new("id", SortDirection.Ascending) };

        var request = new PageRequest(0, 10, orders);
        orders.Clear();

        Assert.Equal([new SortOrder("balance", SortDirection.Descending), new SortOrder("id", SortDirection.Ascending)], request.Sort);
    }

    [Fact]
    public void RejectsASortWithANullOrder()
    {
        Assert.Throws<ArgumentException>(() => new PageRequest(0, 10, [null!]));
    }

    [Fact]
    public void RejectsAnInvalidPageAndAnInvalidSizeTogether()
    {
        var exception = Assert.Throws<ValidationException>(() => new PageRequest(-1, 0));

        Assert.Equal([
            new FieldViolation("page", "common.paging.page.invalid", "Page index must be greater than or equal to zero."),
            new FieldViolation("size", "common.paging.size.invalid", "Page size must be greater than zero."),
        ], exception.Violations);
        Assert.Equal(exception.Violations, PageRequest.Violations(-1, 0));
    }

    [Fact]
    public void RejectsASizeAboveTheMaximumAndAcceptsTheMaximum()
    {
        var exception = Assert.Throws<ValidationException>(() => new PageRequest(0, PageRequest.MaxSize + 1));

        Assert.Equal([new FieldViolation("size", "common.paging.size.too-large", "Page size must be less than or equal to 100.")], exception.Violations);
        Assert.Empty(PageRequest.Violations(0, PageRequest.MaxSize));
        Assert.Empty(PageRequest.Violations(0, 1));
    }
}
