using Io.Example.Diamond.Core.Commons.Time;

namespace Io.Example.Diamond.Bootstrap.Commons;

/// <summary>Adapter that keeps the Core independent of the .NET time provider.</summary>
public sealed class TimeProviderClock(TimeProvider timeProvider) : global::Io.Example.Diamond.Core.Commons.Time.IClock
{
    public DateTimeOffset GetUtcNow() => timeProvider.GetUtcNow();
}
