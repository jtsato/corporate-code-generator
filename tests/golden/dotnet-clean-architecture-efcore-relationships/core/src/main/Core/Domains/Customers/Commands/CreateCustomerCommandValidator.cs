using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Customers.Commands;

internal static class CreateCustomerCommandValidator
{
    public static void Validate(CreateCustomerCommand command)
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

        if (command.RegionId is null)
        {
            violations.Add(new FieldViolation("regionId", "customer.regionId.required", "regionId is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
