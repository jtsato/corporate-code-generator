using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

public sealed record CreateWalletRequest
{
    [JsonPropertyName("id")]
    public Guid? Id { get; init; }
    [JsonPropertyName("balance")]
    public decimal? Balance { get; init; }
}
