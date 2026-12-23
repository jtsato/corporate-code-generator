namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

public sealed class NotFoundException : CoreException
{
    public NotFoundException(string messageKey, string defaultMessage)
        : base(messageKey, defaultMessage)
    {
    }
}
