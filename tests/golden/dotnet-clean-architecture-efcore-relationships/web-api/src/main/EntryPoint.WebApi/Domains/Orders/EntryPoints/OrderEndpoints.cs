using Io.Example.Diamond.Core.Domains.Orders.UseCases;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.Presenters;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Routing;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public static class OrderEndpoints
{
    public static RouteGroupBuilder MapOrderEndpoints(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);

        var group = endpoints.MapGroup("/orders").WithTags("orders");

        group.MapPost(string.Empty, CreateAsync)
            .WithName("CreateOrder")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet(string.Empty, GetPageAsync)
            .WithName("GetOrderPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted", GetDeletedPageAsync)
            .WithName("GetDeletedOrderPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted/{id}", GetDeletedByIdAsync)
            .WithName("GetDeletedOrderById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPost("/{id}/restore", RestoreAsync)
            .WithName("RestoreOrder")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet("/{id}", GetByIdAsync)
            .WithName("GetOrderById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPut("/{id}", UpdateAsync)
            .WithName("UpdateOrder")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapPatch("/{id}", PatchAsync)
            .WithName("PatchOrder")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapDelete("/{id}", DeleteAsync)
            .WithName("DeleteOrder")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        endpoints.MapGroup("/customers/{id}/relationships/billing-customer/orders").WithTags("orders").MapGet(string.Empty, GetPageByBillingCustomerAsync)
            .WithName("GetOrderPageByBillingCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        endpoints.MapGroup("/customers/{id}/relationships/shipping-customer/orders").WithTags("orders").MapGet(string.Empty, GetPageByShippingCustomerAsync)
            .WithName("GetOrderPageByShippingCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        endpoints.MapGroup("/regions/{id}/orders").WithTags("orders").MapGet(string.Empty, GetPageByRegionAsync)
            .WithName("GetOrderPageByRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<Created<OrderResponse>> CreateAsync(
        CreateOrderRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] ICreateOrderUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(OrderPresenter.ToCommand(request), cancellationToken);

        return TypedResults.Created(OrderPresenter.ToLocation(model), OrderPresenter.ToResponse(model));
    }

    private static async Task<Ok<OrderResponse>> GetByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetOrderByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(OrderPresenter.ToQuery(id), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToResponse(model));
    }

    private static async Task<Ok<OrderTombstoneResponse>> GetDeletedByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedOrderByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var tombstone = await useCase.ExecuteAsync(OrderPresenter.ToDeletedByIdQuery(id), cancellationToken);
        return TypedResults.Ok(OrderPresenter.ToTombstoneResponse(tombstone));
    }

    private static async Task<Ok<OrderResponse>> UpdateAsync(
        string id,
        UpdateOrderRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IUpdateOrderUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(OrderPresenter.ToUpdateCommand(id, request), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToResponse(model));
    }

    private static async Task<Ok<OrderResponse>> PatchAsync(
        string id,
        PatchOrderRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IPatchOrderUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(OrderPresenter.ToPatchCommand(id, request), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToResponse(model));
    }

    private static async Task<NoContent> DeleteAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IDeleteOrderUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(OrderPresenter.ToDeleteCommand(id), cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<NoContent> RestoreAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IRestoreOrderUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(OrderPresenter.ToRestoreCommand(id), cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<Ok<OrderPageResponse>> GetPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetOrderPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(OrderPresenter.ToPageQuery(page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<OrderTombstonePageResponse>> GetDeletedPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedOrderPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(OrderPresenter.ToDeletedPageQuery(page, size, filter, sort), cancellationToken);
        return TypedResults.Ok(OrderPresenter.ToTombstonePageResponse(result));
    }

    private static async Task<Ok<OrderPageResponse>> GetPageByBillingCustomerAsync(
        string id,
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetOrderPageByBillingCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(OrderPresenter.ToPageByBillingCustomerQuery(id, page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<OrderPageResponse>> GetPageByShippingCustomerAsync(
        string id,
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetOrderPageByShippingCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(OrderPresenter.ToPageByShippingCustomerQuery(id, page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<OrderPageResponse>> GetPageByRegionAsync(
        string id,
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetOrderPageByRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(OrderPresenter.ToPageByRegionQuery(id, page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(OrderPresenter.ToPageResponse(result));
    }
}
