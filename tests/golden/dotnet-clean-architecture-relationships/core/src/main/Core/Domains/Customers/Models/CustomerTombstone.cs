namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

/// <summary>Payload exposed only by the deleted-record queries.</summary>
public sealed record CustomerTombstone
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }
    public required DateTimeOffset DeletedAt { get; init; }
}
