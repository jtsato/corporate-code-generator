namespace Io.Github.Jtsato.Walletservice.Core.Commons.Time;

/// <summary>Application clock port used by audited use cases.</summary>
public interface IClock
{
    DateTimeOffset GetUtcNow();
}
