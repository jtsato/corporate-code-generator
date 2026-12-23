using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Models;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Queries;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

public interface IGetOrderByIdUseCase
{
    Task<Order> ExecuteAsync(GetOrderByIdQuery query, CancellationToken cancellationToken);
}
