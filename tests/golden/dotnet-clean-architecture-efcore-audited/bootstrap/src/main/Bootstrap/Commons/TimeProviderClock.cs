using Io.Github.Jtsato.Walletservice.Core.Commons.Time;

namespace Io.Github.Jtsato.Walletservice.Bootstrap.Commons;

/// <summary>Adapter that keeps the Core independent of the .NET time provider.</summary>
public sealed class TimeProviderClock(TimeProvider timeProvider) : global::Io.Github.Jtsato.Walletservice.Core.Commons.Time.IClock
{
    public DateTimeOffset GetUtcNow() => timeProvider.GetUtcNow();
}
