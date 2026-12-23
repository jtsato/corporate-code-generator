namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

public sealed class ValidationException : CoreException
{
    public ValidationException(IReadOnlyList<FieldViolation> violations)
        : base("common.error.invalid-request", "Invalid request.")
    {
        Violations = [.. violations];
    }

    public IReadOnlyList<FieldViolation> Violations { get; }
}
