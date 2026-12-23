namespace Io.Example.Diamond.Core.Domains.Orders.Models;

/// <summary>Payload exposed only by the deleted-record queries.</summary>
public sealed record OrderTombstone
{
    public required Guid Id { get; init; }
    public required decimal Total { get; init; }
    public required DateTimeOffset DeletedAt { get; init; }
}
