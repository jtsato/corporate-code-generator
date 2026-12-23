using Io.Example.Diamond.Core.Commons.Exceptions;

namespace Io.Example.Diamond.Core.Domains.Regions.Commands;

internal static class RestoreRegionCommandValidator
{
    public static void Validate(RestoreRegionCommand command)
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
