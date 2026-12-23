using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record OrderTombstonePageResponse
{
    [JsonPropertyName("items")]
    public required IReadOnlyList<OrderTombstoneResponse> Items { get; init; }
    [JsonPropertyName("page")]
    public required int Page { get; init; }
    [JsonPropertyName("size")]
    public required int Size { get; init; }
    [JsonPropertyName("totalItems")]
    public required long TotalItems { get; init; }
    [JsonPropertyName("totalPages")]
    public required long TotalPages { get; init; }
}
