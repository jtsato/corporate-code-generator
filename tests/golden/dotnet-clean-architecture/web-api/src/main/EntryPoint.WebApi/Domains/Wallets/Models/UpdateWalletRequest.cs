using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

public sealed record UpdateWalletRequest
{
    [JsonPropertyName("balance")]
    public decimal? Balance { get; init; }
}
