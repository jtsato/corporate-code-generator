namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

public sealed record RestoreOrderCommand
{
    public Guid? Id { get; init; }
}
