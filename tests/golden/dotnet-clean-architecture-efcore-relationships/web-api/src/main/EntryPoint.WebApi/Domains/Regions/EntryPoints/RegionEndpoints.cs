using Io.Example.Diamond.Core.Domains.Regions.UseCases;
using Io.Example.Diamond.EntryPoint.WebApi.Commons.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;
using Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Presenters;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Routing;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.EntryPoints;

public static class RegionEndpoints
{
    public static RouteGroupBuilder MapRegionEndpoints(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);

        var group = endpoints.MapGroup("/regions").WithTags("regions");

        group.MapPost(string.Empty, CreateAsync)
            .WithName("CreateRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet(string.Empty, GetPageAsync)
            .WithName("GetRegionPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted", GetDeletedPageAsync)
            .WithName("GetDeletedRegionPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted/{id}", GetDeletedByIdAsync)
            .WithName("GetDeletedRegionById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPost("/{id}/restore", RestoreAsync)
            .WithName("RestoreRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet("/{id}", GetByIdAsync)
            .WithName("GetRegionById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPut("/{id}", UpdateAsync)
            .WithName("UpdateRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapPatch("/{id}", PatchAsync)
            .WithName("PatchRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapDelete("/{id}", DeleteAsync)
            .WithName("DeleteRegion")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<Created<RegionResponse>> CreateAsync(
        CreateRegionRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] ICreateRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(RegionPresenter.ToCommand(request), cancellationToken);

        return TypedResults.Created(RegionPresenter.ToLocation(model), RegionPresenter.ToResponse(model));
    }

    private static async Task<Ok<RegionResponse>> GetByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetRegionByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(RegionPresenter.ToQuery(id), cancellationToken);

        return TypedResults.Ok(RegionPresenter.ToResponse(model));
    }

    private static async Task<Ok<RegionTombstoneResponse>> GetDeletedByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedRegionByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var tombstone = await useCase.ExecuteAsync(RegionPresenter.ToDeletedByIdQuery(id), cancellationToken);
        return TypedResults.Ok(RegionPresenter.ToTombstoneResponse(tombstone));
    }

    private static async Task<Ok<RegionResponse>> UpdateAsync(
        string id,
        UpdateRegionRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IUpdateRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(RegionPresenter.ToUpdateCommand(id, request), cancellationToken);

        return TypedResults.Ok(RegionPresenter.ToResponse(model));
    }

    private static async Task<Ok<RegionResponse>> PatchAsync(
        string id,
        PatchRegionRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IPatchRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(RegionPresenter.ToPatchCommand(id, request), cancellationToken);

        return TypedResults.Ok(RegionPresenter.ToResponse(model));
    }

    private static async Task<NoContent> DeleteAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IDeleteRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(RegionPresenter.ToDeleteCommand(id), cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<NoContent> RestoreAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IRestoreRegionUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(RegionPresenter.ToRestoreCommand(id), cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<Ok<RegionPageResponse>> GetPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetRegionPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(RegionPresenter.ToPageQuery(page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(RegionPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<RegionTombstonePageResponse>> GetDeletedPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedRegionPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(RegionPresenter.ToDeletedPageQuery(page, size, filter, sort), cancellationToken);
        return TypedResults.Ok(RegionPresenter.ToTombstonePageResponse(result));
    }
}
