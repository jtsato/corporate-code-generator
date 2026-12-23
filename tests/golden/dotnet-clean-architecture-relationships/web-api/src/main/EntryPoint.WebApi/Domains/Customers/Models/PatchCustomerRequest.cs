using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Customerorderservice.EntryPoint.WebApi.Domains.Customers.Models;

/// <summary>
/// A partial update: a value the client left out stays as it is, and a value it sent, even null, is supplied.
/// </summary>
public sealed class PatchCustomerRequest
{
    [JsonPropertyName("name")]
    public string? Name
    {
        get;
        init
        {
            field = value;
            NameProvided = true;
        }
    }

    [JsonIgnore]
    public bool NameProvided { get; private set; }

    [JsonPropertyName("email")]
    public string? Email
    {
        get;
        init
        {
            field = value;
            EmailProvided = true;
        }
    }

    [JsonIgnore]
    public bool EmailProvided { get; private set; }
}
