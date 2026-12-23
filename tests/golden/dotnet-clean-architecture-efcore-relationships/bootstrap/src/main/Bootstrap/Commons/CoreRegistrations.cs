using Io.Example.Diamond.Core.Commons.Time;
using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Io.Example.Diamond.Core.Domains.Regions.UseCases;

namespace Io.Example.Diamond.Bootstrap.Commons;

public static class CoreRegistrations
{
    public static IServiceCollection AddCore(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddSingleton<TimeProvider>(TimeProvider.System);
        services.AddSingleton<IClock, TimeProviderClock>();
        services.AddScoped<ICreateRegionUseCase, CreateRegionUseCase>();
        services.AddScoped<IGetRegionByIdUseCase, GetRegionByIdUseCase>();
        services.AddScoped<IGetRegionPageUseCase, GetRegionPageUseCase>();
        services.AddScoped<IUpdateRegionUseCase, UpdateRegionUseCase>();
        services.AddScoped<IPatchRegionUseCase, PatchRegionUseCase>();
        services.AddScoped<IDeleteRegionUseCase, DeleteRegionUseCase>();
        services.AddScoped<IRestoreRegionUseCase, RestoreRegionUseCase>();
        services.AddScoped<IGetDeletedRegionByIdUseCase, GetDeletedRegionByIdUseCase>();
        services.AddScoped<IGetDeletedRegionPageUseCase, GetDeletedRegionPageUseCase>();
        services.AddScoped<ICreateCustomerUseCase, CreateCustomerUseCase>();
        services.AddScoped<IGetCustomerByIdUseCase, GetCustomerByIdUseCase>();
        services.AddScoped<IGetCustomerPageUseCase, GetCustomerPageUseCase>();
        services.AddScoped<IUpdateCustomerUseCase, UpdateCustomerUseCase>();
        services.AddScoped<IPatchCustomerUseCase, PatchCustomerUseCase>();
        services.AddScoped<IDeleteCustomerUseCase, DeleteCustomerUseCase>();
        services.AddScoped<IRestoreCustomerUseCase, RestoreCustomerUseCase>();
        services.AddScoped<IGetDeletedCustomerByIdUseCase, GetDeletedCustomerByIdUseCase>();
        services.AddScoped<IGetDeletedCustomerPageUseCase, GetDeletedCustomerPageUseCase>();
        services.AddScoped<IGetCustomerPageByRegionUseCase, GetCustomerPageByRegionUseCase>();
        services.AddScoped<ICreateOrderUseCase, CreateOrderUseCase>();
        services.AddScoped<IGetOrderByIdUseCase, GetOrderByIdUseCase>();
        services.AddScoped<IGetOrderPageUseCase, GetOrderPageUseCase>();
        services.AddScoped<IUpdateOrderUseCase, UpdateOrderUseCase>();
        services.AddScoped<IPatchOrderUseCase, PatchOrderUseCase>();
        services.AddScoped<IDeleteOrderUseCase, DeleteOrderUseCase>();
        services.AddScoped<IRestoreOrderUseCase, RestoreOrderUseCase>();
        services.AddScoped<IGetDeletedOrderByIdUseCase, GetDeletedOrderByIdUseCase>();
        services.AddScoped<IGetDeletedOrderPageUseCase, GetDeletedOrderPageUseCase>();
        services.AddScoped<IGetOrderPageByBillingCustomerUseCase, GetOrderPageByBillingCustomerUseCase>();
        services.AddScoped<IGetOrderPageByShippingCustomerUseCase, GetOrderPageByShippingCustomerUseCase>();
        services.AddScoped<IGetOrderPageByRegionUseCase, GetOrderPageByRegionUseCase>();
        return services;
    }
}
