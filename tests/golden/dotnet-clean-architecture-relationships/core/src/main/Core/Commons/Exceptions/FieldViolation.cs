namespace Io.Github.Jtsato.Customerorderservice.Core.Commons.Exceptions;

public sealed record FieldViolation(string Field, string MessageKey, string DefaultMessage);
