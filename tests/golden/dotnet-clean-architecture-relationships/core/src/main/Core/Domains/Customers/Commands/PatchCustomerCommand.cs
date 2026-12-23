namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

public sealed record PatchCustomerCommand
{
    public Guid? Id { get; init; }

    public string? Name { get; init; }

    public bool NameProvided { get; init; }

    public string? Email { get; init; }

    public bool EmailProvided { get; init; }
}
