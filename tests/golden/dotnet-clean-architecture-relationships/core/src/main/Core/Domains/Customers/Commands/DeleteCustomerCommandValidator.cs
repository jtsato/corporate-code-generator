using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

internal static class DeleteCustomerCommandValidator
{
    public static void Validate(DeleteCustomerCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
