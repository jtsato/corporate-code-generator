using Io.Example.Diamond.Core.Domains.Orders.Models;
using Io.Example.Diamond.Core.Domains.Orders.Queries;

namespace Io.Example.Diamond.Core.Domains.Orders.UseCases;

public interface IGetOrderByIdUseCase
{
    Task<Order> ExecuteAsync(GetOrderByIdQuery query, CancellationToken cancellationToken);
}
