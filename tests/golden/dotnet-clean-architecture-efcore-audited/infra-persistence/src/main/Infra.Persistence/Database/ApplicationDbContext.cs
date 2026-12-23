using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Models;


namespace Io.Github.Jtsato.Walletservice.Infra.Persistence.Database;

public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{

    public DbSet<WalletEntity> Wallets => Set<WalletEntity>();


    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var walletentity = modelBuilder.Entity<WalletEntity>();
        walletentity.ToTable("wallets");
        walletentity.HasKey(value => value.Id);
        walletentity.Property(value => value.Id).ValueGeneratedNever();
        walletentity.Property(value => value.DeletedAt).IsRequired(false);
        walletentity.Property(value => value.DeletionScope).IsRequired();
        walletentity.Property(value => value.CreatedAt).IsRequired();
        walletentity.Property(value => value.UpdatedAt).IsRequired();

        walletentity.Property(value => value.Id).IsRequired(true);

        walletentity.Property(value => value.Id).HasConversion<Guid>();



        walletentity.Property(value => value.Balance).IsRequired(true);


        walletentity.HasIndex(value => new { value.Balance, value.DeletionScope }).IsUnique();




    }

    /// <summary>Stores a date and time as its UTC instant: PostgreSQL accepts no other offset, and SQLite can then order it.</summary>
    private sealed class UtcConverter() : ValueConverter<DateTimeOffset, DateTime>(
        value => value.UtcDateTime,
        value => new DateTimeOffset(DateTime.SpecifyKind(value, DateTimeKind.Utc)));
}
