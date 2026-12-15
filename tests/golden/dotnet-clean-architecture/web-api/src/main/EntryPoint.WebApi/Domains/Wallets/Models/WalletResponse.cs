using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

public sealed record WalletResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("balance")]
    public required decimal Balance { get; init; }
}
