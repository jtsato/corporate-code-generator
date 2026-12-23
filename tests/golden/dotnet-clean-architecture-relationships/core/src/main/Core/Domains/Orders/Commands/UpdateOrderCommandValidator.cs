using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Orders.Commands;

internal static class UpdateOrderCommandValidator
{
    public static void Validate(UpdateOrderCommand command)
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

        if (string.IsNullOrWhiteSpace(command.Status))
        {
            violations.Add(new FieldViolation("status", "order.status.required", "Status is required."));
        }

        if (command.CustomerId is null)
        {
            violations.Add(new FieldViolation("customerId", "order.customerId.required", "customerId is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
