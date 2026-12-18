using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

public sealed record WalletTombstoneResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("balance")]
    public required decimal Balance { get; init; }
    [JsonPropertyName("deletedAt")]
    public required DateTimeOffset DeletedAt { get; init; }
}
