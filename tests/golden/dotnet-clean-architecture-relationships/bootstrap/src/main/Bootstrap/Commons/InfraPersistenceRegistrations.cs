using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Gateways;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Gateways;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.Bootstrap.Commons;

public static class InfraPersistenceRegistrations
{
    public static IServiceCollection AddInfraPersistence(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<PersistenceTransaction>();
        services.AddSingleton<CustomerRepository>();
        services.AddSingleton<ICreateCustomerGateway, CreateCustomerProvider>();
        services.AddSingleton<IGetCustomerByIdGateway, GetCustomerByIdProvider>();
        services.AddSingleton<IGetCustomerPageGateway, GetCustomerPageProvider>();
        services.AddSingleton<IUpdateCustomerGateway, UpdateCustomerProvider>();
        services.AddSingleton<IDeleteCustomerGateway, DeleteCustomerProvider>();
        services.AddSingleton<IRestoreCustomerGateway, RestoreCustomerProvider>();
        services.AddSingleton<IGetDeletedCustomerByIdGateway, GetDeletedCustomerByIdProvider>();
        services.AddSingleton<IGetDeletedCustomerPageGateway, GetDeletedCustomerPageProvider>();
        services.AddSingleton<OrderRepository>();
        services.AddSingleton<ICreateOrderGateway, CreateOrderProvider>();
        services.AddSingleton<IGetOrderByIdGateway, GetOrderByIdProvider>();
        services.AddSingleton<IGetOrderPageGateway, GetOrderPageProvider>();
        services.AddSingleton<IUpdateOrderGateway, UpdateOrderProvider>();
        services.AddSingleton<IDeleteOrderGateway, DeleteOrderProvider>();
        services.AddSingleton<IRestoreOrderGateway, RestoreOrderProvider>();
        services.AddSingleton<IGetDeletedOrderByIdGateway, GetDeletedOrderByIdProvider>();
        services.AddSingleton<IGetDeletedOrderPageGateway, GetDeletedOrderPageProvider>();

        return services;
    }
}
