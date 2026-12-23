using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

internal static class PatchCustomerCommandValidator
{
    public static void Validate(PatchCustomerCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (command.NameProvided && string.IsNullOrWhiteSpace(command.Name))
        {
            violations.Add(new FieldViolation("name", "customer.name.required", "Name is required."));
        }

        if (command.EmailProvided && string.IsNullOrWhiteSpace(command.Email))
        {
            violations.Add(new FieldViolation("email", "customer.email.required", "Email is required."));
        }

        if (!(command.NameProvided || command.EmailProvided))
        {
            violations.Add(new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
