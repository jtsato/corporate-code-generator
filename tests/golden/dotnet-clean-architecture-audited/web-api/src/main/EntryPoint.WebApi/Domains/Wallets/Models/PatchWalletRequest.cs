using System.Text.Json.Serialization;

namespace Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.Models;

/// <summary>
/// A partial update: a value the client left out stays as it is, and a value it sent, even null, is supplied.
/// </summary>
public sealed class PatchWalletRequest
{
    [JsonPropertyName("balance")]
    public decimal? Balance
    {
        get;
        init
        {
            field = value;
            BalanceProvided = true;
        }
    }

    [JsonIgnore]
    public bool BalanceProvided { get; private set; }
}
