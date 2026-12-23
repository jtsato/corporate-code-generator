using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Orders.Commands;

internal static class PatchOrderCommandValidator
{
    public static void Validate(PatchOrderCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (command.TotalProvided && command.Total is null)
        {
            violations.Add(new FieldViolation("total", "order.total.required", "Total is required."));
        }

        if (command.BillingCustomerIdProvided && command.BillingCustomerId is null)
        {
            violations.Add(new FieldViolation("billingCustomerId", "order.billingCustomerId.required", "billingCustomerId is required."));
        }

        if (!(command.TotalProvided || command.BillingCustomerIdProvided || command.ShippingCustomerIdProvided || command.RegionIdProvided))
        {
            violations.Add(new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
