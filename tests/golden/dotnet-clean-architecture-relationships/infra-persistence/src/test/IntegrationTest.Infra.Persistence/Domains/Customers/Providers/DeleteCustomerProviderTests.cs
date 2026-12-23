using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Commons.Transactions;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Orders.Repositories;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class DeleteCustomerProviderTests
{
    [Fact]
    public async Task RemovesTheStoredEntity()
    {
        var repository = new CustomerRepository();
        var provider = new DeleteCustomerProvider(repository, new OrderRepository(), new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);

        Assert.True(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
        Assert.NotNull(await repository.FindDeletedByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsFalseForAnUnknownIdentifier()
    {
        var provider = new DeleteCustomerProvider(new CustomerRepository(), new OrderRepository(), new PersistenceTransaction());

        var result = await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken);

        Assert.False(result);
    }

    [Fact]
    public async Task KeepsTheDeletedIdentifierReserved()
    {
        var repository = new CustomerRepository();
        var provider = new DeleteCustomerProvider(repository, new OrderRepository(), new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken);
        await Assert.ThrowsAsync<global::Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions.ConflictException>(
            () => repository.AddAsync(Stored(), cancellationToken));

        var page = await new GetCustomerPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([OtherModel()], page.Items);
    }

    [Fact]
    public async Task RemovesNothingWhenCanceled()
    {
        var repository = new CustomerRepository();
        var provider = new DeleteCustomerProvider(repository, new OrderRepository(), new PersistenceTransaction());
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(new Guid("00000000-0000-4000-8000-000000000001"), new CancellationToken(canceled: true)));

        Assert.Equal(Stored(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    private static CustomerEntity Stored()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
    }

    private static CustomerEntity Other()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        };
    }

    private static Customer StoredModel()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
    }

    private static Customer OtherModel()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000002"),
            Name = "sample-2",
            Email = "sample-2",
        };
    }
}
