using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.UseCases;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.UseCases;

namespace Io.Github.Jtsato.Customerorderservice.Bootstrap.Commons;

public static class CoreRegistrations
{
    public static IServiceCollection AddCore(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<ICreateCustomerUseCase, CreateCustomerUseCase>();
        services.AddSingleton<IGetCustomerByIdUseCase, GetCustomerByIdUseCase>();
        services.AddSingleton<IGetCustomerPageUseCase, GetCustomerPageUseCase>();
        services.AddSingleton<IUpdateCustomerUseCase, UpdateCustomerUseCase>();
        services.AddSingleton<IPatchCustomerUseCase, PatchCustomerUseCase>();
        services.AddSingleton<IDeleteCustomerUseCase, DeleteCustomerUseCase>();
        services.AddSingleton<IRestoreCustomerUseCase, RestoreCustomerUseCase>();
        services.AddSingleton<IGetDeletedCustomerByIdUseCase, GetDeletedCustomerByIdUseCase>();
        services.AddSingleton<IGetDeletedCustomerPageUseCase, GetDeletedCustomerPageUseCase>();
        services.AddSingleton<ICreateOrderUseCase, CreateOrderUseCase>();
        services.AddSingleton<IGetOrderByIdUseCase, GetOrderByIdUseCase>();
        services.AddSingleton<IGetOrderPageUseCase, GetOrderPageUseCase>();
        services.AddSingleton<IUpdateOrderUseCase, UpdateOrderUseCase>();
        services.AddSingleton<IPatchOrderUseCase, PatchOrderUseCase>();
        services.AddSingleton<IDeleteOrderUseCase, DeleteOrderUseCase>();
        services.AddSingleton<IRestoreOrderUseCase, RestoreOrderUseCase>();
        services.AddSingleton<IGetDeletedOrderByIdUseCase, GetDeletedOrderByIdUseCase>();
        services.AddSingleton<IGetDeletedOrderPageUseCase, GetDeletedOrderPageUseCase>();
        services.AddSingleton<IGetOrderPageByCustomerUseCase, GetOrderPageByCustomerUseCase>();

        return services;
    }
}
