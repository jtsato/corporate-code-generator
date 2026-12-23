using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;
using Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Models;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Providers;
using Io.Github.Jtsato.Customerorderservice.Infra.Persistence.Domains.Customers.Repositories;
using Xunit;

namespace Io.Github.Jtsato.Customerorderservice.IntegrationTest.Infra.Persistence.Domains.Customers.Providers;

public sealed class CreateCustomerProviderTests
{
    [Fact]
    public async Task StoresTheEntityThroughTheRepository()
    {
        var repository = new CustomerRepository();
        var provider = new CreateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
        var expected = new CustomerEntity
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };

        var result = await provider.ExecuteAsync(model, cancellationToken);

        Assert.Equal(model, result);
        Assert.Equal(expected, await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), cancellationToken));
    }

    [Fact]
    public async Task RejectsAnIdentifierAlreadyStored()
    {
        var repository = new CustomerRepository();
        var provider = new CreateCustomerProvider(repository);
        var cancellationToken = TestContext.Current.CancellationToken;
        var model = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };
        await provider.ExecuteAsync(model, cancellationToken);

        var exception = await Assert.ThrowsAsync<ConflictException>(
            () => provider.ExecuteAsync(model, cancellationToken));

        Assert.Equal("customer.already-exists", exception.MessageKey);
        Assert.Equal("Customer already exists.", exception.Message);
        Assert.Equal(["id"], exception.Violations.Select(violation => violation.Field));
        Assert.All(exception.Violations, violation => Assert.Equal("common.conflict.value.duplicate", violation.MessageKey));
    }

    [Fact]
    public async Task StoresNothingWhenCanceled()
    {
        var repository = new CustomerRepository();
        var provider = new CreateCustomerProvider(repository);
        var model = new Customer
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Name = "sample",
            Email = "sample",
        };

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => provider.ExecuteAsync(model, new CancellationToken(canceled: true)));

        Assert.Null(await repository.FindByIdAsync(new Guid("00000000-0000-4000-8000-000000000001"), TestContext.Current.CancellationToken));
    }
}
