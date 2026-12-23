using Io.Example.Diamond.Core.Domains.Customers.UseCases;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.Presenters;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Routing;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Customers.EntryPoints;

public static class CustomerEndpoints
{
    public static RouteGroupBuilder MapCustomerEndpoints(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);

        var group = endpoints.MapGroup("/customers").WithTags("customers");

        group.MapPost(string.Empty, CreateAsync)
            .WithName("CreateCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet(string.Empty, GetPageAsync)
            .WithName("GetCustomerPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted", GetDeletedPageAsync)
            .WithName("GetDeletedCustomerPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted/{id}", GetDeletedByIdAsync)
            .WithName("GetDeletedCustomerById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPost("/{id}/restore", RestoreAsync)
            .WithName("RestoreCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet("/{id}", GetByIdAsync)
            .WithName("GetCustomerById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPut("/{id}", UpdateAsync)
            .WithName("UpdateCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapPatch("/{id}", PatchAsync)
            .WithName("PatchCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapDelete("/{id}", DeleteAsync)
            .WithName("DeleteCustomer")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        endpoints.MapGroup("/regions/{id}/customers").WithTags("customers").MapGet(string.Empty, GetPageByRegionAsync)
            .WithName("GetCustomerPageByRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<Created<CustomerResponse>> CreateAsync(
        CreateCustomerRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] ICreateCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(CustomerPresenter.ToCommand(request), cancellationToken);

        return TypedResults.Created(CustomerPresenter.ToLocation(model), CustomerPresenter.ToResponse(model));
    }

    private static async Task<Ok<CustomerResponse>> GetByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetCustomerByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(CustomerPresenter.ToQuery(id), cancellationToken);

        return TypedResults.Ok(CustomerPresenter.ToResponse(model));
    }

    private static async Task<Ok<CustomerTombstoneResponse>> GetDeletedByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedCustomerByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var tombstone = await useCase.ExecuteAsync(CustomerPresenter.ToDeletedByIdQuery(id), cancellationToken);
        return TypedResults.Ok(CustomerPresenter.ToTombstoneResponse(tombstone));
    }

    private static async Task<Ok<CustomerResponse>> UpdateAsync(
        string id,
        UpdateCustomerRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IUpdateCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(CustomerPresenter.ToUpdateCommand(id, request), cancellationToken);

        return TypedResults.Ok(CustomerPresenter.ToResponse(model));
    }

    private static async Task<Ok<CustomerResponse>> PatchAsync(
        string id,
        PatchCustomerRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IPatchCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(CustomerPresenter.ToPatchCommand(id, request), cancellationToken);

        return TypedResults.Ok(CustomerPresenter.ToResponse(model));
    }

    private static async Task<NoContent> DeleteAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IDeleteCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(CustomerPresenter.ToDeleteCommand(id), cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<NoContent> RestoreAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IRestoreCustomerUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(CustomerPresenter.ToRestoreCommand(id), cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<Ok<CustomerPageResponse>> GetPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetCustomerPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(CustomerPresenter.ToPageQuery(page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(CustomerPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<CustomerTombstonePageResponse>> GetDeletedPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedCustomerPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(CustomerPresenter.ToDeletedPageQuery(page, size, filter, sort), cancellationToken);
        return TypedResults.Ok(CustomerPresenter.ToTombstonePageResponse(result));
    }

    private static async Task<Ok<CustomerPageResponse>> GetPageByRegionAsync(
        string id,
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetCustomerPageByRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(CustomerPresenter.ToPageByRegionQuery(id, page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(CustomerPresenter.ToPageResponse(result));
    }
}
