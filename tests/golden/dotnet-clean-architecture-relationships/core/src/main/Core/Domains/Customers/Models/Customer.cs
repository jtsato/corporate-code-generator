namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;

public sealed record Customer
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }
}
