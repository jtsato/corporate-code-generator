using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Io.Example.Diamond.Infra.Persistence.Domains.Regions.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Customers.Models;
using Io.Example.Diamond.Infra.Persistence.Domains.Orders.Models;


namespace Io.Example.Diamond.Infra.Persistence.Database;

public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{

    public DbSet<RegionEntity> Regions => Set<RegionEntity>();

    public DbSet<CustomerEntity> Customers => Set<CustomerEntity>();

    public DbSet<OrderEntity> Orders => Set<OrderEntity>();


    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var regionentity = modelBuilder.Entity<RegionEntity>();
        regionentity.ToTable("regions");
        regionentity.HasKey(value => value.Id);
        regionentity.Property(value => value.Id).ValueGeneratedNever();
        regionentity.Property(value => value.DeletedAt).IsRequired(false);
        regionentity.Property(value => value.DeletionScope).IsRequired();

        regionentity.Property(value => value.Id).IsRequired(true);

        regionentity.Property(value => value.Id).HasConversion<Guid>();



        regionentity.Property(value => value.Name).IsRequired(true);





        var customerentity = modelBuilder.Entity<CustomerEntity>();
        customerentity.ToTable("customers");
        customerentity.HasKey(value => value.Id);
        customerentity.Property(value => value.Id).ValueGeneratedNever();
        customerentity.Property(value => value.DeletedAt).IsRequired(false);
        customerentity.Property(value => value.DeletionScope).IsRequired();
        customerentity.Property(value => value.CreatedAt).IsRequired();
        customerentity.Property(value => value.UpdatedAt).IsRequired();

        customerentity.Property(value => value.Id).IsRequired(true);

        customerentity.Property(value => value.Id).HasConversion<Guid>();



        customerentity.Property(value => value.Name).IsRequired(true);



        customerentity.Property(value => value.RegionId).IsRequired(true);

        customerentity.Property(value => value.RegionId).HasConversion<Guid>();




        customerentity.HasOne<RegionEntity>().WithMany().HasForeignKey(value => value.RegionId).OnDelete(DeleteBehavior.Restrict);


        var orderentity = modelBuilder.Entity<OrderEntity>();
        orderentity.ToTable("orders");
        orderentity.HasKey(value => value.Id);
        orderentity.Property(value => value.Id).ValueGeneratedNever();
        orderentity.Property(value => value.DeletedAt).IsRequired(false);
        orderentity.Property(value => value.DeletionScope).IsRequired();

        orderentity.Property(value => value.Id).IsRequired(true);

        orderentity.Property(value => value.Id).HasConversion<Guid>();



        orderentity.Property(value => value.Total).IsRequired(true);



        orderentity.Property(value => value.BillingCustomerId).IsRequired(true);

        orderentity.Property(value => value.BillingCustomerId).HasConversion<Guid>();



        orderentity.Property(value => value.ShippingCustomerId).IsRequired(false);

        orderentity.Property(value => value.ShippingCustomerId).HasConversion<Guid>();



        orderentity.Property(value => value.RegionId).IsRequired(false);

        orderentity.Property(value => value.RegionId).HasConversion<Guid>();




        orderentity.HasOne<CustomerEntity>().WithMany().HasForeignKey(value => value.BillingCustomerId).OnDelete(DeleteBehavior.Restrict);

        orderentity.HasOne<CustomerEntity>().WithMany().HasForeignKey(value => value.ShippingCustomerId).OnDelete(DeleteBehavior.Restrict);

        orderentity.HasOne<RegionEntity>().WithMany().HasForeignKey(value => value.RegionId).OnDelete(DeleteBehavior.Restrict);


    }

    /// <summary>Stores a date and time as its UTC instant: PostgreSQL accepts no other offset, and SQLite can then order it.</summary>
    private sealed class UtcConverter() : ValueConverter<DateTimeOffset, DateTime>(
        value => value.UtcDateTime,
        value => new DateTimeOffset(DateTime.SpecifyKind(value, DateTimeKind.Utc)));
}
