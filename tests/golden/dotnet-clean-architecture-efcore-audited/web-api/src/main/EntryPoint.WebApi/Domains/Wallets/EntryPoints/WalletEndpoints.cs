using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.UseCases;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Models;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Presenters;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Routing;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints;

public static class WalletEndpoints
{
    public static RouteGroupBuilder MapWalletEndpoints(this IEndpointRouteBuilder endpoints)
    {
        ArgumentNullException.ThrowIfNull(endpoints);

        var group = endpoints.MapGroup("/wallets").WithTags("wallets");

        group.MapPost(string.Empty, CreateAsync)
            .WithName("CreateWallet")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet(string.Empty, GetPageAsync)
            .WithName("GetWalletPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted", GetDeletedPageAsync)
            .WithName("GetDeletedWalletPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/deleted/{id}", GetDeletedByIdAsync)
            .WithName("GetDeletedWalletById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPost("/{id}/restore", RestoreAsync)
            .WithName("RestoreWallet")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapGet("/{id}", GetByIdAsync)
            .WithName("GetWalletById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        group.MapPut("/{id}", UpdateAsync)
            .WithName("UpdateWallet")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapPatch("/{id}", PatchAsync)
            .WithName("PatchWallet")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound)
            .Produces<ResponseStatus>(StatusCodes.Status409Conflict);

        group.MapDelete("/{id}", DeleteAsync)
            .WithName("DeleteWallet")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<Created<WalletResponse>> CreateAsync(
        CreateWalletRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] ICreateWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToCommand(request), cancellationToken);

        return TypedResults.Created(WalletPresenter.ToLocation(model), WalletPresenter.ToResponse(model));
    }

    private static async Task<Ok<WalletResponse>> GetByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetWalletByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToQuery(id), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToResponse(model));
    }

    private static async Task<Ok<WalletTombstoneResponse>> GetDeletedByIdAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedWalletByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var tombstone = await useCase.ExecuteAsync(WalletPresenter.ToDeletedByIdQuery(id), cancellationToken);
        return TypedResults.Ok(WalletPresenter.ToTombstoneResponse(tombstone));
    }

    private static async Task<Ok<WalletResponse>> UpdateAsync(
        string id,
        UpdateWalletRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IUpdateWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToUpdateCommand(id, request), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToResponse(model));
    }

    private static async Task<Ok<WalletResponse>> PatchAsync(
        string id,
        PatchWalletRequest request,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IPatchWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToPatchCommand(id, request), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToResponse(model));
    }

    private static async Task<NoContent> DeleteAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IDeleteWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(WalletPresenter.ToDeleteCommand(id), cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<NoContent> RestoreAsync(
        string id,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IRestoreWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        await useCase.ExecuteAsync(WalletPresenter.ToRestoreCommand(id), cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<Ok<WalletPageResponse>> GetPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetWalletPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(WalletPresenter.ToPageQuery(page, size, filter, sort), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToPageResponse(result));
    }

    private static async Task<Ok<WalletTombstonePageResponse>> GetDeletedPageAsync(
        string? page,
        string? size,
        string[]? filter,
        string[]? sort,
        [global::Microsoft.AspNetCore.Mvc.FromServices] IGetDeletedWalletPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(WalletPresenter.ToDeletedPageQuery(page, size, filter, sort), cancellationToken);
        return TypedResults.Ok(WalletPresenter.ToTombstonePageResponse(result));
    }
}
