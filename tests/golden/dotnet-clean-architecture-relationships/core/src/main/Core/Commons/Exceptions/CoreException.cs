namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

public abstract class CoreException : Exception
{
    protected CoreException(string messageKey, string defaultMessage)
        : base(defaultMessage)
    {
        MessageKey = messageKey;
    }

    public string MessageKey { get; }
}
