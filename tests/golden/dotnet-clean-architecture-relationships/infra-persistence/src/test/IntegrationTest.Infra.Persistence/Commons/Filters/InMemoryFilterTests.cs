using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Filters;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Commons.Filters;

public sealed class InMemoryFilterTests
{
    [Fact]
    public void MatchesTheNullChecksOnAbsentAndPresentValues()
    {
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.IsNull, []), null));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.IsNull, []), 1));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.IsNotNull, []), null));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.IsNotNull, []), 1));
    }

    [Fact]
    public void IsFalseForEveryOtherOperatorOnAnAbsentValue()
    {
        foreach (var filterOperator in Enum.GetValues<FilterOperator>().Where(value => value is not (FilterOperator.IsNull or FilterOperator.IsNotNull)))
        {
            var condition = new FilterCondition("field", filterOperator, ["a"]);

            Assert.False(InMemoryFilter.Matches(condition, null), filterOperator.ToString());
        }
    }

    [Fact]
    public void ComparesEqualityAndMembershipWithEquals()
    {
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Equal, [1.50m]), 1.5m));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Equal, ["a"]), "A"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Equal, [1]), 1L));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.In, ["a", "b"]), "b"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.In, ["a", "b"]), "c"));
    }

    [Fact]
    public void NegatesEqualityOnlyForAPresentValue()
    {
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.NotEqual, ["a"]), "b"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.NotEqual, ["a"]), "a"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.NotEqual, ["a"]), null));
    }

    [Fact]
    public void OrdersValuesWithTheComparisonOperators()
    {
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.GreaterThan, [1]), 2));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.GreaterThan, [2]), 2));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.GreaterThanOrEqual, [2]), 2));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.LessThan, [2m]), 1.5m));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.LessThan, [2m]), 2m));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.LessThanOrEqual, [2m]), 2m));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.LessThan, [new DateOnly(2025, 1, 2)]), new DateOnly(2025, 1, 1)));
    }

    [Fact]
    public void RejectsOrderingText()
    {
        var condition = new FilterCondition("field", FilterOperator.GreaterThan, ["a"]);

        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(condition, "b"));
    }

    [Fact]
    public void RejectsOrderingValuesOfDifferentTypes()
    {
        var condition = new FilterCondition("field", FilterOperator.LessThan, [1L]);

        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(condition, 1));
    }

    [Fact]
    public void MatchesTheTextOperatorsOrdinally()
    {
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Contains, ["ell"]), "hello"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Contains, ["ELL"]), "hello"));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.StartsWith, ["he"]), "hello"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.StartsWith, ["lo"]), "hello"));
        Assert.True(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.EndsWith, ["lo"]), "hello"));
        Assert.False(InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.EndsWith, ["he"]), "hello"));
    }

    [Fact]
    public void RejectsTextOperatorsOnNonTextAndAWrongNumberOfValues()
    {
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Contains, ["1"]), 1));
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Contains, [1]), "1"));
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Equal, []), "a"));
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.Equal, ["a", "b"]), "a"));
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.In, []), "a"));
        Assert.Throws<InvalidOperationException>(() => InMemoryFilter.Matches(new FilterCondition("field", FilterOperator.IsNull, ["a"]), null));
        Assert.Throws<ArgumentNullException>(() => InMemoryFilter.Matches(null!, "a"));
    }
}
