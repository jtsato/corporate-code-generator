using Io.Example.Diamond.Core.Domains.Customers.Gateways;
using Io.Example.Diamond.Core.Domains.Orders.Gateways;
using Io.Example.Diamond.Core.Domains.Regions.Gateways;
using Io.Example.Diamond.Infra.Persistence.Commons.Transactions;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Repositories;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Providers;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Repositories;

using Io.Example.Diamond.Infra.Persistence.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace Io.Example.Diamond.Bootstrap.Commons;

public static class InfraPersistenceRegistrations
{
    public static IServiceCollection AddInfraPersistence(this IServiceCollection services, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Default")));

        services.AddScoped<PersistenceTransaction>();
        services.AddScoped<RegionRepository>();
        services.AddScoped<ICreateRegionGateway, CreateRegionProvider>();
        services.AddScoped<IGetRegionByIdGateway, GetRegionByIdProvider>();
        services.AddScoped<IGetRegionPageGateway, GetRegionPageProvider>();
        services.AddScoped<IUpdateRegionGateway, UpdateRegionProvider>();
        services.AddScoped<IDeleteRegionGateway, DeleteRegionProvider>();
        services.AddScoped<IRestoreRegionGateway, RestoreRegionProvider>();
        services.AddScoped<IGetDeletedRegionByIdGateway, GetDeletedRegionByIdProvider>();
        services.AddScoped<IGetDeletedRegionPageGateway, GetDeletedRegionPageProvider>();
        services.AddScoped<CustomerRepository>();
        services.AddScoped<ICreateCustomerGateway, CreateCustomerProvider>();
        services.AddScoped<IGetCustomerByIdGateway, GetCustomerByIdProvider>();
        services.AddScoped<IGetCustomerPageGateway, GetCustomerPageProvider>();
        services.AddScoped<IUpdateCustomerGateway, UpdateCustomerProvider>();
        services.AddScoped<IDeleteCustomerGateway, DeleteCustomerProvider>();
        services.AddScoped<IRestoreCustomerGateway, RestoreCustomerProvider>();
        services.AddScoped<IGetDeletedCustomerByIdGateway, GetDeletedCustomerByIdProvider>();
        services.AddScoped<IGetDeletedCustomerPageGateway, GetDeletedCustomerPageProvider>();
        services.AddScoped<OrderRepository>();
        services.AddScoped<ICreateOrderGateway, CreateOrderProvider>();
        services.AddScoped<IGetOrderByIdGateway, GetOrderByIdProvider>();
        services.AddScoped<IGetOrderPageGateway, GetOrderPageProvider>();
        services.AddScoped<IUpdateOrderGateway, UpdateOrderProvider>();
        services.AddScoped<IDeleteOrderGateway, DeleteOrderProvider>();
        services.AddScoped<IRestoreOrderGateway, RestoreOrderProvider>();
        services.AddScoped<IGetDeletedOrderByIdGateway, GetDeletedOrderByIdProvider>();
        services.AddScoped<IGetDeletedOrderPageGateway, GetDeletedOrderPageProvider>();
        return services;
    }

    public static async Task EnsureDevelopmentDatabaseAsync(this IServiceProvider services, IHostEnvironment environment)
    {
        if (!environment.IsDevelopment()) return;
        await using var scope = services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await context.Database.EnsureCreatedAsync();
    }
}
