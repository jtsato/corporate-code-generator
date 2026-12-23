using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

public sealed record OrderTombstoneResponse
{
    [JsonPropertyName("id")]
    public required Guid Id { get; init; }
    [JsonPropertyName("total")]
    public required decimal Total { get; init; }
    [JsonPropertyName("status")]
    public required string Status { get; init; }
    [JsonPropertyName("deletedAt")]
    public required DateTimeOffset DeletedAt { get; init; }
}
