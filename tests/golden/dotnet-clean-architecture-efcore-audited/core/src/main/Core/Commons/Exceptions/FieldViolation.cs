namespace Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions;

public sealed record FieldViolation(string Field, string MessageKey, string DefaultMessage);
