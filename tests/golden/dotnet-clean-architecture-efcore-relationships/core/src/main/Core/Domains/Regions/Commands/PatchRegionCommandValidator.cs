using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

internal static class PatchRegionCommandValidator
{
    public static void Validate(PatchRegionCommand command)
    {
        ArgumentNullException.ThrowIfNull(command);

        var violations = new List<FieldViolation>();

        if (command.Id is null)
        {
            violations.Add(new FieldViolation("id", "common.identifier.required", "Identifier is required."));
        }

        if (command.NameProvided && string.IsNullOrWhiteSpace(command.Name))
        {
            violations.Add(new FieldViolation("name", "region.name.required", "Name is required."));
        }

        if (!command.NameProvided)
        {
            violations.Add(new FieldViolation("command", "common.patch.field.required", "At least one field must be provided."));
        }

        if (violations.Count > 0)
        {
            throw new ValidationException(violations);
        }
    }
}
