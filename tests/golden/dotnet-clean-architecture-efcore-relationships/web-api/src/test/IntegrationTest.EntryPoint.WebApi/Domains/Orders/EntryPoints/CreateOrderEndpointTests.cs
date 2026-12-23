using Io.Example.Diamond.Core.Domains.Orders.Models;
using Xunit;

namespace Io.Example.Diamond.IntegrationTest.EntryPoint.WebApi.Domains.Orders.EntryPoints;

public sealed class CreateOrderEndpointTests
{
    [Fact]
    public async Task CreatesTheEntityAndReturnsItsLocation()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");
        var expected = new Order
        {
            Id = new Guid("00000000-0000-4000-8000-000000000001"),
            Total = 1.5m,
            BillingCustomerId = new Guid("00000000-0000-4000-8000-000000000001"),
            ShippingCustomerId = new Guid("00000000-0000-4000-8000-000000000002"),
            RegionId = new Guid("00000000-0000-4000-8000-000000000001"),
        };

        using var response = await host.Client.PostAsync("/orders", content, cancellationToken);

        Assert.Equal(201, (int)response.StatusCode);
        Assert.Equal("/orders/00000000-0000-4000-8000-000000000001", response.Headers.Location?.OriginalString);
        Assert.Equal("""{"id":"00000000-0000-4000-8000-000000000001","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal([expected], gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesWithTheirFields()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/orders", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Identifier is required."},{"name":"total","message":"Total is required."},{"name":"billingCustomerId","message":"billingCustomerId is required."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMissingValuesInTheRequestedLocale()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        host.Client.DefaultRequestHeaders.TryAddWithoutValidation("Accept-Language", "pt-BR");
        using var content = new StringContent("{}", null, "application/json");

        using var response = await host.Client.PostAsync("/orders", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("pt-BR", Assert.Single(response.Content.Headers.ContentLanguage));
        using var body = global::System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Equal("Requisição inválida.", body.RootElement.GetProperty("message").GetString());
        Assert.Equal(
            ["id|Identificador é obrigatório.", "total|O campo Total é obrigatório.", "billingCustomerId|O campo billingCustomerId é obrigatório."],
            body.RootElement.GetProperty("fields").EnumerateArray().Select(field => $"{field.GetProperty("name").GetString()}|{field.GetProperty("message").GetString()}").ToArray());
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsAValueOfTheWrongTypeWithoutEchoingIt()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("""{"id":"rejected-value","total":1.5,"billingCustomerId":"00000000-0000-4000-8000-000000000001","shippingCustomerId":"00000000-0000-4000-8000-000000000002","regionId":"00000000-0000-4000-8000-000000000001"}""", null, "application/json");

        using var response = await host.Client.PostAsync("/orders", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[{"name":"id","message":"Invalid value."}]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }

    [Fact]
    public async Task RejectsMalformedJson()
    {
        var gateway = new FakeOrderGateway();
        await using var host = await gateway.StartAsync();
        var cancellationToken = TestContext.Current.CancellationToken;
        using var content = new StringContent("{", null, "application/json");

        using var response = await host.Client.PostAsync("/orders", content, cancellationToken);

        Assert.Equal(400, (int)response.StatusCode);
        Assert.Equal("""{"code":400,"message":"Invalid request.","fields":[]}""", await response.Content.ReadAsStringAsync(cancellationToken));
        Assert.Empty(gateway.Stored);
    }
}
