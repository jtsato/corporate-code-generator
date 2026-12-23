using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Orders.Models;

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

    [JsonPropertyName("billingCustomerId")]
    public Guid? BillingCustomerId
    {
        get;
        init
        {
            field = value;
            BillingCustomerIdProvided = true;
        }
    }

    [JsonIgnore]
    public bool BillingCustomerIdProvided { get; private set; }

    [JsonPropertyName("shippingCustomerId")]
    public Guid? ShippingCustomerId
    {
        get;
        init
        {
            field = value;
            ShippingCustomerIdProvided = true;
        }
    }

    [JsonIgnore]
    public bool ShippingCustomerIdProvided { get; private set; }

    [JsonPropertyName("regionId")]
    public Guid? RegionId
    {
        get;
        init
        {
            field = value;
            RegionIdProvided = true;
        }
    }

    [JsonIgnore]
    public bool RegionIdProvided { get; private set; }
}
