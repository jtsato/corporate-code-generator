using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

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

        if (command.StatusProvided && string.IsNullOrWhiteSpace(command.Status))
        {
            violations.Add(new FieldViolation("status", "order.status.required", "Status is required."));
        }

        if (command.CustomerIdProvided && command.CustomerId is null)
        {
            violations.Add(new FieldViolation("customerId", "order.customerId.required", "customerId is required."));
        }

        if (!(command.TotalProvided || command.StatusProvided || command.CustomerIdProvided))
        {
            violations.Add(new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
