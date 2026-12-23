namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

public sealed record PatchOrderCommand
{
    public Guid? Id { get; init; }

    public decimal? Total { get; init; }

    public bool TotalProvided { get; init; }

    public string? Status { get; init; }

    public bool StatusProvided { get; init; }

    public Guid? CustomerId { get; init; }

    public bool CustomerIdProvided { get; init; }
}
