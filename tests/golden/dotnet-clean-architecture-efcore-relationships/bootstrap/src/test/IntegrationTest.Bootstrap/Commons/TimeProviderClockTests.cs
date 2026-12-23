using Io.Example.Diamond.Bootstrap.Commons;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.Bootstrap.Commons;

public sealed class TimeProviderClockTests
{
    [Fact]
    public void ReadsTheInjectedTimeProvider()
    {
        var expected = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
        var clock = new global::Io.Example.Diamond.Bootstrap.Commons.TimeProviderClock(new FixedTimeProvider(expected));

        Assert.Equal(expected, clock.GetUtcNow());
    }

    private sealed class FixedTimeProvider(DateTimeOffset value) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => value;
    }
}
