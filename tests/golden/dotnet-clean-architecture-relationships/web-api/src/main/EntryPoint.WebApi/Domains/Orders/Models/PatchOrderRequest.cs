using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Orders.Models;

/// <summary>
/// A partial update: a value the client left out stays as it is, and a value it sent, even null, is supplied.
/// </summary>
public sealed class PatchOrderRequest
{
    [JsonPropertyName("total")]
    public decimal? Total
    {
        get;
        init
        {
            field = value;
            TotalProvided = true;
        }
    }

    [JsonIgnore]
    public bool TotalProvided { get; private set; }

    [JsonPropertyName("status")]
    public string? Status
    {
        get;
        init
        {
            field = value;
            StatusProvided = true;
        }
    }

    [JsonIgnore]
    public bool StatusProvided { get; private set; }

    [JsonPropertyName("customerId")]
    public Guid? CustomerId
    {
        get;
        init
        {
            field = value;
            CustomerIdProvided = true;
        }
    }

    [JsonIgnore]
    public bool CustomerIdProvided { get; private set; }
}
