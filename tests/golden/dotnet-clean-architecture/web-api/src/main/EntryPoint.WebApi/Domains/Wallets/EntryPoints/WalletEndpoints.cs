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
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet(string.Empty, GetPageAsync)
            .WithName("GetWalletPage")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest);

        group.MapGet("/{id}", GetByIdAsync)
            .WithName("GetWalletById")
            .Produces<ResponseStatus>(StatusCodes.Status400BadRequest)
            .Produces<ResponseStatus>(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<Created<WalletResponse>> CreateAsync(
        CreateWalletRequest request,
        ICreateWalletUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToCommand(request), cancellationToken);

        return TypedResults.Created(WalletPresenter.ToLocation(model), WalletPresenter.ToResponse(model));
    }

    private static async Task<Ok<WalletResponse>> GetByIdAsync(
        string id,
        IGetWalletByIdUseCase useCase,
        CancellationToken cancellationToken)
    {
        var model = await useCase.ExecuteAsync(WalletPresenter.ToQuery(id), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToResponse(model));
    }

    private static async Task<Ok<WalletPageResponse>> GetPageAsync(
        string? page,
        string? size,
        string[]? filter,
        IGetWalletPageUseCase useCase,
        CancellationToken cancellationToken)
    {
        var result = await useCase.ExecuteAsync(WalletPresenter.ToPageQuery(page, size, filter), cancellationToken);

        return TypedResults.Ok(WalletPresenter.ToPageResponse(result));
    }
}
