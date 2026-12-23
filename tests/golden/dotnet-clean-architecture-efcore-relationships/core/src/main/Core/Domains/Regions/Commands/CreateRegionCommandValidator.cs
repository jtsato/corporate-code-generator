using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

internal static class CreateRegionCommandValidator
{
    public static void Validate(CreateRegionCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (string.IsNullOrWhiteSpace(command.Name))
        {
            violations.Add(new FieldViolation("name", "region.name.required", "Name is required."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
