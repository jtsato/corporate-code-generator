namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

public sealed record DeleteOrderCommand
{
    public Guid? Id { get; init; }
}
