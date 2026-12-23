namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

public sealed class ConflictException : CoreException
{
    public ConflictException(string messageKey, string defaultMessage, IReadOnlyList<FieldViolation> violations)
        : base(messageKey, defaultMessage)
    {
        ArgumentNullException.ThrowIfNull(violations);
        Violations = [.. violations];
    }

    public IReadOnlyList<FieldViolation> Violations { get; }
}
