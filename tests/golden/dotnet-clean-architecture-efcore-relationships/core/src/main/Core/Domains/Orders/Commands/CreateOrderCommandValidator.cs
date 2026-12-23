using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

internal static class CreateOrderCommandValidator
{
    public static void Validate(CreateOrderCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (command.Total is null)
        {
            violations.Add(new FieldViolation("total", "order.total.required", "Total is required."));
        }

        if (command.BillingCustomerId is null)
        {
            violations.Add(new FieldViolation("billingCustomerId", "order.billingCustomerId.required", "billingCustomerId is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
