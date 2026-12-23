namespace Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;

public sealed record CustomerEntity
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string DeletionScope { get; set; } = "ACTIVE";
}
