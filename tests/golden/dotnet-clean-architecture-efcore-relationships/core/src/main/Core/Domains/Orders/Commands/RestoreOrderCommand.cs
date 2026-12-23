namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

public sealed record RestoreOrderCommand
{
    public Guid? Id { get; init; }
}
