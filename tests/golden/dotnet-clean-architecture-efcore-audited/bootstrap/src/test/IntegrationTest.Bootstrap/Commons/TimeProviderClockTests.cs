using Io.Github.Jtsato.Walletservice.Bootstrap.Commons;
using Xunit;

namespace Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap.Commons;

public sealed class TimeProviderClockTests
{
    [Fact]
    public void ReadsTheInjectedTimeProvider()
    {
        var expected = new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero);
        var clock = new global::Io.Github.Jtsato.Walletservice.Bootstrap.Commons.TimeProviderClock(new FixedTimeProvider(expected));

        Assert.Equal(expected, clock.GetUtcNow());
    }

    private sealed class FixedTimeProvider(DateTimeOffset value) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => value;
    }
}
