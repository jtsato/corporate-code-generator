using Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;

namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Mappers;

internal static class WalletMapper
{
    public static WalletEntity ToEntity(Wallet model)
    {
        return new WalletEntity
        {
            Id = model.Id,
            Balance = model.Balance,
            CreatedAt = model.CreatedAt,
            UpdatedAt = model.UpdatedAt,
        };
    }

    public static Wallet ToModel(WalletEntity entity)
    {
        return new Wallet
        {
            Id = entity.Id,
            Balance = entity.Balance,
            CreatedAt = entity.CreatedAt,
            UpdatedAt = entity.UpdatedAt,
        };
    }

    public static WalletTombstone ToTombstone(WalletEntity entity)
    {
        ArgumentNullException.ThrowIfNull(entity);

        return new WalletTombstone
        {
            Id = entity.Id,
            Balance = entity.Balance,
            DeletedAt = entity.DeletedAt ?? throw new InvalidOperationException("A deleted entity must have DeletedAt."),
        };
    }
}
