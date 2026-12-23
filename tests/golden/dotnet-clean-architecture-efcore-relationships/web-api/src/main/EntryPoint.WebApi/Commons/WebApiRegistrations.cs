using System.Text.Json.Serialization;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Exceptions;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.EntryPoints;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.EntryPoints;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.EntryPoints;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Io.Example.Diamond.EntryPoint.WebApi.Commons;

public static class WebApiRegistrations
{
    public static IServiceCollection AddWebApi(
        this IServiceCollection services,
        global::Microsoft.Extensions.Configuration.IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(configuration);

        var allowedOrigins = ReadAllowedOrigins(configuration);
        if (allowedOrigins.Length > 0)
        {
            services.AddCors(options => options.AddDefaultPolicy(policy =>
            {
                if (allowedOrigins.Length == 1 && allowedOrigins[0] == "*")
                {
                    policy.AllowAnyOrigin();
                }
                else
                {
                    policy.WithOrigins(allowedOrigins);
                }

                policy.AllowAnyHeader().AllowAnyMethod();
            }));
        }

        services.AddExceptionHandler<WebApiExceptionHandler>();
        services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);
        services.ConfigureHttpJsonOptions(options =>
        {
            options.SerializerOptions.PropertyNameCaseInsensitive = false;
            options.SerializerOptions.NumberHandling = JsonNumberHandling.Strict;
        });

        services.AddHealthChecks();

        return services;
    }

    public static IApplicationBuilder UseWebApi(
        this IApplicationBuilder application,
        global::Microsoft.Extensions.Configuration.IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(application);
        ArgumentNullException.ThrowIfNull(configuration);

        var pipeline = application.UseExceptionHandler(new ExceptionHandlerOptions { ExceptionHandler = static _ => Task.CompletedTask });
        if (ReadAllowedOrigins(configuration).Length > 0)
        {
            pipeline.UseCors();
        }

        return pipeline;
    }

    private static string[] ReadAllowedOrigins(
        global::Microsoft.Extensions.Configuration.IConfiguration configuration)
    {
        var origins = new List<string>();
        var hasWildcard = false;
        var hasExplicitOrigin = false;

        foreach (var child in configuration.GetSection("Cors:AllowedOrigins").GetChildren())
        {
            var value = child.Value;
            if (string.IsNullOrWhiteSpace(value))
            {
                continue;
            }

            origins.Add(value);
            hasWildcard |= value == "*";
            hasExplicitOrigin |= value != "*";
        }

        if (hasWildcard && hasExplicitOrigin)
        {
            throw new InvalidOperationException(
                "Cors:AllowedOrigins cannot combine '*' with explicit origins.");
        }

        return origins.ToArray();
    }

    public static IEndpointRouteBuilder MapHealthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);

        endpoints.MapHealthChecks("/health-check/live").ExcludeFromDescription();
        endpoints.MapHealthChecks("/health-check/ready").ExcludeFromDescription();

        return endpoints;
    }

    public static IEndpointRouteBuilder MapWebApi(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);
        endpoints.MapHealthEndpoints();

        endpoints.MapRegionEndpoints();
        endpoints.MapCustomerEndpoints();
        endpoints.MapOrderEndpoints();

        return endpoints;
    }
}
