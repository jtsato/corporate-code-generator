using Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

namespace Io.Github.Jtsato.Customerorderservice.Core.Domains.Customers.Commands;

internal static class UpdateCustomerCommandValidator
{
    public static void Validate(UpdateCustomerCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (string.IsNullOrWhiteSpace(command.Name))
        {
            violations.Add(new FieldViolation("name", "customer.name.required", "Name is required."));
        }

        if (string.IsNullOrWhiteSpace(command.Email))
        {
            violations.Add(new FieldViolation("email", "customer.email.required", "Email is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
