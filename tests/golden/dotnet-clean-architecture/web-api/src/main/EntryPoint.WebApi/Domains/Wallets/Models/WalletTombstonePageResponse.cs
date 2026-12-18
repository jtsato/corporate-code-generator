using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

public sealed record WalletTombstonePageResponse
{
    [JsonPropertyName("items")]
    public required IReadOnlyList<WalletTombstoneResponse> Items { get; init; }
    [JsonPropertyName("page")]
    public required int Page { get; init; }
    [JsonPropertyName("size")]
    public required int Size { get; init; }
    [JsonPropertyName("totalItems")]
    public required long TotalItems { get; init; }
    [JsonPropertyName("totalPages")]
    public required long TotalPages { get; init; }
}
