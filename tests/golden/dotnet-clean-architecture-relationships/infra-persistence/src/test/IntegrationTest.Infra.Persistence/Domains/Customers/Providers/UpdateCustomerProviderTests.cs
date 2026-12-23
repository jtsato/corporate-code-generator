using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Filters;
using Io.Github.Jtsato.Customerorderservice.Core.Commons.Paging;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class UpdateCustomerProviderTests
{
    [Fact]
    public async Task ReplacesTheStoredEntity()
    {
        var repository = new CustomerRepository();
        var provider = new UpdateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        var model = Updated();

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(StoredUpdated(), await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task ReturnsNullForAnUnknownIdentifier()
    {
        var repository = new CustomerRepository();
        var provider = new UpdateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;

        var result = await provider.ExecuteAsync(Updated(), cancellationToken);

        Assert.Null(result);
        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task KeepsTheInsertionPositionOfTheReplacedEntity()
    {
        var repository = new CustomerRepository();
        var provider = new UpdateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);
        await repository.AddAsync(Other(), cancellationToken);

        await provider.ExecuteAsync(StoredModel(), cancellationToken);

        var page = await new GetCustomerPageProvider(repository).ExecuteAsync(new PageRequest(0, 20), FilterExpression.Empty, cancellationToken);
        Assert.Equal([StoredModel(), OtherModel()], page.Items);
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = new CustomerRepository();
        var provider = new UpdateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        await repository.AddAsync(Stored(), cancellationToken);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(Updated(), new CancellationToken(canceled: true)));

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

    private static CustomerEntity StoredUpdated()
    {
        return new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            Email = "sample-2",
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

    private static Customer Updated()
    {
        return new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample-2",
            Email = "sample-2",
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
