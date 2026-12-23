using System.Text.Json.Serialization;

namespace Io.Example.Diamond.EntryPoint.WebApi.Domains.Regions.Models;

/// <summary>
/// A partial update: a value the client left out stays as it is, and a value it sent, even null, is supplied.
/// </summary>
public sealed class PatchRegionRequest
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
}
