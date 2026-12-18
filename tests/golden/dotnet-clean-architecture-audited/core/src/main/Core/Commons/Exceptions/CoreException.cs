namespace Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;

public abstract class CoreException : Exception
{
    protected CoreException(string messageKey, string defaultMessage)
        : base(defaultMessage)
    {
        MessageKey = messageKey;
    }

    public string MessageKey { get; }
}
