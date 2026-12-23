namespace Io.Example.Diamond.Core.Commons.Time;

/// <summary>Application clock port used by audited use cases.</summary>
public interface IClock
{
    DateTimeOffset GetUtcNow();
}
